#!/usr/bin/env tsx
import { readFileSync } from 'node:fs'
import { verifyAgentProofPack, verifyArtifactBytes } from '../services/proofVerification'
import { readWalrusBlob } from '../services/walrusPublication'
import { canonicalSha256, sha256Hex } from '../services/agentProof'

function usage(): never {
  console.error('Usage: npm run proof:verify -- <proof-pack.json|walrus-blob-id>')
  process.exit(2)
}

async function main() {
  const path = process.argv[2]
  if (!path || path.startsWith('-')) usage()

  const bytes = /^[A-Za-z0-9_-]{20,}$/.test(path)
    ? await readWalrusBlob(path)
    : new Uint8Array(readFileSync(path))
  let parsed: unknown
  try {
    parsed = JSON.parse(new TextDecoder().decode(bytes))
  } catch (error) {
    console.error(`proof pack: FAIL — invalid JSON (${error instanceof Error ? error.message : String(error)})`)
    process.exit(1)
  }

  const report = await verifyAgentProofPack(parsed)
  const rawSha256 = await sha256Hex(bytes)
  const canonical = report.canonicalPackSha256 ?? await canonicalSha256(parsed)
  const byteCheck = report.canonicalPackSha256 === null
    ? null
    : await verifyArtifactBytes(bytes, report.canonicalPackSha256)

  console.log(`proof pack: ${report.passed && byteCheck?.passed !== false ? 'PASS' : 'FAIL'}`)
  console.log(`raw artifact sha256: ${rawSha256}`)
  console.log(`canonical pack sha256: ${canonical}`)
  if (rawSha256 !== canonical) {
    console.log('note: stored bytes are not canonical serialization; chain anchors should use the canonical digest')
  }
  if (byteCheck) {
    console.log(`${byteCheck.passed ? 'PASS' : 'FAIL'} ${byteCheck.id}: ${byteCheck.label}${byteCheck.detail ? ` — ${byteCheck.detail}` : ''}`)
  }
  for (const check of report.checks) {
    console.log(`${check.passed ? 'PASS' : 'FAIL'} ${check.id}: ${check.label}${check.detail ? ` — ${check.detail}` : ''}`)
  }

  process.exit(report.passed && byteCheck?.passed !== false ? 0 : 1)
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
})
