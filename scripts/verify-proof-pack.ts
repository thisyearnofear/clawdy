#!/usr/bin/env tsx
import { readFileSync } from 'node:fs'
import { verifyAgentProofPack, verifyArtifactBytes } from '../services/proofVerification'
import { parseProofArtifact } from '../services/proofArtifact'
import { readWalrusBlob, WALRUS_MAINNET_AGGREGATOR } from '../services/walrusPublication'
import { verifyProofAnchorOnChain } from '../services/proofAnchorVerification'
import { CLAWDY_PROOF_MAINNET_PACKAGE_ID, CLAWDY_PROOF_TESTNET_PACKAGE_ID, suiClientForNetwork, type SuiProofNetwork } from '../services/suiPublication'
import { canonicalSha256, sha256Hex } from '../services/agentProof'

function usage(): never {
  console.error('Usage: npm run proof:verify -- <proof-pack.json[.gz]|walrus-blob-id> [expected-artifact-sha256] [--sui-object <object-id>] [--network testnet|mainnet] [--sui-package <package-id>] [--walrus-blob <blob-id>]')
  process.exit(2)
}

async function main() {
  const path = process.argv[2]
  if (!path || path.startsWith('-')) usage()
  const positional = process.argv[3] && !process.argv[3].startsWith('-') ? process.argv[3] : null
  const flagValue = (name: string): string | null => {
    const index = process.argv.indexOf(name)
    return index >= 0 ? process.argv[index + 1] ?? null : null
  }
  const expectedArtifactSha256 = flagValue('--artifact-sha256') ?? positional
  if (expectedArtifactSha256 !== null && !/^[0-9a-f]{64}$/.test(expectedArtifactSha256)) {
    throw new Error('expected artifact sha256 must be lowercase hex')
  }
  const suiObjectId = flagValue('--sui-object')
  const networkArg = flagValue('--network') ?? 'testnet'
  if (networkArg !== 'testnet' && networkArg !== 'mainnet') throw new Error('--network must be testnet or mainnet')
  const network = networkArg as SuiProofNetwork

  const inputIsBlobId = /^[A-Za-z0-9_-]{20,}$/.test(path) && !path.includes('/') && !path.endsWith('.gz')
  const walrusBlobId = inputIsBlobId ? path : flagValue('--walrus-blob')
  if (suiObjectId && !walrusBlobId) throw new Error('chain verification needs the Walrus blob id; pass --walrus-blob when verifying a local file')
  const packageId = flagValue('--sui-package') ?? (network === 'testnet' ? CLAWDY_PROOF_TESTNET_PACKAGE_ID : CLAWDY_PROOF_MAINNET_PACKAGE_ID)
  const bytes = inputIsBlobId
    ? await readWalrusBlob(path, network === 'mainnet' ? { aggregatorUrl: WALRUS_MAINNET_AGGREGATOR } : {})
    : new Uint8Array(readFileSync(path))
  const artifactSha256 = await sha256Hex(bytes)
  let parsed: unknown
  let encoding: string
  try {
    const decoded = await parseProofArtifact(bytes)
    parsed = decoded.parsed
    encoding = decoded.encoding
  } catch (error) {
    console.error(`proof pack: FAIL — ${error instanceof Error ? error.message : String(error)}`)
    process.exit(1)
  }

  const report = await verifyAgentProofPack(parsed)
  const canonical = report.canonicalPackSha256 ?? await canonicalSha256(parsed)
  const byteCheck = expectedArtifactSha256 === null ? null : await verifyArtifactBytes(bytes, expectedArtifactSha256)
  const anchor = suiObjectId && report.pack
    ? await verifyProofAnchorOnChain(suiClientForNetwork(network), {
      proofObjectId: suiObjectId,
      packageId,
      artifactSha256,
      checkpointSha256: report.pack.subject.checkpointSha256,
      walrusBlobId: walrusBlobId!,
      schemaVersion: report.pack.schemaVersion,
      transactionDigest: null,
    })
    : null
  const passed = report.passed && byteCheck?.passed !== false && anchor?.passed !== false

  console.log(`proof pack: ${passed ? 'PASS' : 'FAIL'}`)
  console.log(`artifact encoding: ${encoding}`)
  console.log(`artifact sha256: ${artifactSha256}`)
  console.log(`canonical pack sha256: ${canonical}`)
  if (byteCheck) {
    console.log(`${byteCheck.passed ? 'PASS' : 'FAIL'} ${byteCheck.id}: ${byteCheck.label}${byteCheck.detail ? ` — ${byteCheck.detail}` : ''}`)
  } else {
    console.log('note: pass an expected artifact sha256 to compare these exact bytes with a chain anchor')
  }
  for (const check of report.checks) {
    console.log(`${check.passed ? 'PASS' : 'FAIL'} ${check.id}: ${check.label}${check.detail ? ` — ${check.detail}` : ''}`)
  }
  if (anchor) {
    console.log(`${anchor.passed ? 'PASS' : 'FAIL'} sui-anchor: ${anchor.detail}`)
  }

  process.exit(passed ? 0 : 1)
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
})
