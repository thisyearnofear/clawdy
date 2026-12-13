#!/usr/bin/env tsx
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { sha256Hex, validateAgentProofPackShape, type AgentProofPack } from '../services/agentProof'
import { verifyAgentProofPack, verifyArtifactBytes } from '../services/proofVerification'
import { parseProofArtifact } from '../services/proofArtifact'
import { parseResumableWriteBlobStep, preflightProofPublication, proofChainConfigFromEnv, resumableWriteBlobStepJson } from '../services/proofChain'
import { CLAWDY_PROOF_MAINNET_PACKAGE_ID, CLAWDY_PROOF_TESTNET_PACKAGE_ID, executeProofAnchor, proofPublisherFromSecret } from '../services/suiPublication'
import { readWalrusBlob } from '../services/walrusPublication'
import { WALRUS_AGGREGATOR_HOST, walrusClientForNetwork, writeWalrusBlobSigned } from '../services/walrusSignerPublication'

/**
 * Publish one already-generated canonical proof pack. Defaults to testnet and
 * the checked-in testnet package id. Mainnet remains deliberately non-default:
 * it requires PROOF_PUBLICATION_NETWORK=mainnet and an operator-funded key
 * supplied through the environment or key file.
 *
 * Usage:
 *   npx tsx scripts/publish-proof-pack.ts <proof-pack.json.gz>
 * Key input (never printed):
 *   PROOF_PUBLISHER_PRIVATE_KEY=... or PROOF_PUBLISHER_KEY_FILE=/path/key
 */

function usage(): never {
  console.error('Usage: npx tsx scripts/publish-proof-pack.ts <proof-pack.json.gz>')
  process.exit(2)
}

function publisherSecret(): string {
  if (process.env.PROOF_PUBLISHER_PRIVATE_KEY) return process.env.PROOF_PUBLISHER_PRIVATE_KEY
  const path = process.env.PROOF_PUBLISHER_KEY_FILE ?? join(homedir(), '.clawdy', 'proof-testnet-ed25519.key')
  if (!existsSync(path)) throw new Error(`proof publisher key file not found: ${path}`)
  return readFileSync(path, 'utf8').trim()
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function main() {
  const path = process.argv[2]
  if (!path || path.startsWith('-')) usage()
  const bytes = new Uint8Array(readFileSync(path))
  const { parsed } = await parseProofArtifact(bytes)
  validateAgentProofPackShape(parsed)
  const pack = parsed as AgentProofPack
  const artifactSha256 = await sha256Hex(bytes)

  const config = proofChainConfigFromEnv(process.env, CLAWDY_PROOF_TESTNET_PACKAGE_ID, CLAWDY_PROOF_MAINNET_PACKAGE_ID)
  const secret = config.publisherSecretKey ?? publisherSecret()
  if (!config.packageId || !secret) throw new Error('proof-chain-not-configured')
  const keypair = proofPublisherFromSecret(secret)
  const client = walrusClientForNetwork(config.network, config.maxUploadTipMist)

  const preflight = await preflightProofPublication({
    client,
    keypair,
    network: config.network,
    packageId: config.packageId,
    byteLength: bytes.byteLength,
    artifactSha256: artifactSha256,
    checkpointSha256: pack.subject.checkpointSha256,
    weightsHash: pack.subject.weightsHash,
    walrusEpochs: config.walrusEpochs,
    maxWalCostBaseUnits: config.maxWalCostBaseUnits,
    maxUploadTipMist: config.maxUploadTipMist,
    maxEstimatedSuiMist: config.maxEstimatedSuiMist,
  })
  console.log(`preflight: ${preflight.ok ? 'PASS' : 'FAIL'}`)
  console.log(JSON.stringify({
    network: preflight.network,
    publisherAddress: preflight.publisherAddress,
    walrusCost: preflight.walrusCost,
    estimatedSuiMist: preflight.estimatedSuiMist,
    anchorDryRun: preflight.anchorDryRun,
    reasons: preflight.reasons,
  }, null, 2))
  if (!preflight.ok) process.exit(1)

  const resumePath = `${path}.walrus-step.json`
  const resume = existsSync(resumePath) ? parseResumableWriteBlobStep(readFileSync(resumePath, 'utf8')) : undefined
  const written = await writeWalrusBlobSigned({
    client,
    bytes,
    signer: keypair,
    epochs: config.walrusEpochs,
    owner: keypair.toSuiAddress(),
    resume,
    onStep: step => {
      const json = resumableWriteBlobStepJson(step)
      if (json) writeFileSync(resumePath, json, { mode: 0o600 })
      console.log(`walrus step: ${step.step}`)
    },
  })

  let readback: Uint8Array | null = null
  let lastError: unknown = null
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      readback = await readWalrusBlob(written.blobId, { aggregatorUrl: WALRUS_AGGREGATOR_HOST[config.network] })
      const check = await verifyArtifactBytes(readback, artifactSha256)
      if (check.passed) break
      lastError = new Error(check.detail ?? 'readback digest mismatch')
    } catch (error) {
      lastError = error
    }
    await sleep(1000 * (attempt + 1))
  }
  if (!readback) throw lastError instanceof Error ? lastError : new Error('Walrus readback failed')
  const finalByteCheck = await verifyArtifactBytes(readback, artifactSha256)
  if (!finalByteCheck.passed) throw new Error(`Walrus readback digest mismatch: ${finalByteCheck.detail}`)

  const report = await verifyAgentProofPack(pack)
  if (!report.passed) throw new Error('local proof verification failed; refusing to anchor')
  rmSync(resumePath, { force: true })

  const anchor = await executeProofAnchor(client, keypair, {
    packageId: config.packageId,
    artifactSha256: artifactSha256,
    checkpointSha256: pack.subject.checkpointSha256,
    weightsHash: pack.subject.weightsHash,
    walrusBlobId: written.blobId,
    schemaVersion: pack.schemaVersion,
    createdAtMs: Date.now(),
  })

  console.log('proof publication: PASS')
  console.log(JSON.stringify({
    network: config.network,
    artifactSha256,
    walrusBlobId: written.blobId,
    walrusBlobObjectId: written.blobObjectId,
    walrusEndEpoch: written.endEpoch,
    walrusBlobUrl: `${WALRUS_AGGREGATOR_HOST[config.network]}/v1/blobs/${encodeURIComponent(written.blobId)}`,
    suiPackageId: config.packageId,
    suiTransactionDigest: anchor.digest,
    suiProofObjectId: anchor.proofObjectId,
    verificationChecks: report.checks.length,
  }, null, 2))
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
