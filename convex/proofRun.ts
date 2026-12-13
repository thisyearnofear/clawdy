'use node'

import { ConvexError, v } from 'convex/values'
import { randomBytes, randomInt } from 'node:crypto'
import nodeProcess from 'node:process'
import { internal } from './_generated/api'
import { action, internalAction } from './_generated/server'
import { buildAgentProofPack, canonicalSha256, sha256Hex } from '../services/agentProof'
import { buildLadderContext, parseSubmission, runPublicCertificationMatch } from '../services/ladderRunner'
import { SEASON_0_BASE_CHECKPOINT } from '../services/policyModel'
import {
  parseResumableWriteBlobStep,
  preflightProofPublication,
  proofChainConfigured,
  proofChainConfigFromEnv,
  resumableWriteBlobStepJson,
} from '../services/proofChain'
import { CLAWDY_PROOF_MAINNET_PACKAGE_ID, CLAWDY_PROOF_TESTNET_PACKAGE_ID, executeProofAnchor, proofPublisherFromSecret } from '../services/suiPublication'
import { verifyArtifactBytes } from '../services/proofVerification'
import { encodeProofArtifact } from '../services/proofArtifact'
import { readWalrusBlob } from '../services/walrusPublication'
import { WALRUS_AGGREGATOR_HOST, walrusClientForNetwork, writeWalrusBlobSigned } from '../services/walrusSignerPublication'
import { resolveCaller } from './lib/identity'

/**
 * Server-paid public evidence publication. The action never trusts a client
 * result: it validates the checkpoint, re-runs the public certification match,
 * rebuilds the canonical pack, cost-gates the chain write, uploads through the
 * Walrus relay, verifies readback bytes, and only then anchors on Sui.
 */

function proofSlug(): string {
  return randomBytes(9).toString('base64url')
}

async function terrainOrigin(): Promise<string> {
  const origin = nodeProcess.env.ASSET_BASE_URL ?? nodeProcess.env.SITE_URL
  if (!origin) throw new ConvexError('proof-terrain-not-configured')
  return origin
}

async function proofCourseContext() {
  const origin = await terrainOrigin()
  const response = await fetch(new URL('/terrain/sandstone-basin.glb', origin))
  if (!response.ok) throw new ConvexError(`terrain unavailable (${response.status})`)
  return buildLadderContext(new Uint8Array(await response.arrayBuffer()))
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function readbackProofBytes(blobId: string, network: 'testnet' | 'mainnet', expectedArtifactSha256: string) {
  let lastError: unknown = null
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const bytes = await readWalrusBlob(blobId, { aggregatorUrl: WALRUS_AGGREGATOR_HOST[network] })
      const check = await verifyArtifactBytes(bytes, expectedArtifactSha256)
      if (check.passed) return bytes
      lastError = new Error(check.detail ?? 'Walrus readback digest mismatch')
    } catch (error) {
      lastError = error
    }
    if (attempt < 4) await sleep(1000 * (attempt + 1))
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError ?? 'Walrus readback failed'))
}

/** Queue one public proof publication. Guests use their normal browser guest key; signed-in users are re-keyed server-side. */
export const publish = action({
  args: {
    guestKey: v.string(),
    checkpointJson: v.string(),
  },
  returns: v.object({ proofId: v.string(), status: v.literal('queued') }),
  handler: async (ctx, args): Promise<{ proofId: string; status: 'queued' }> => {
    const caller = await resolveCaller(ctx, args.guestKey)
    let checkpoint
    try {
      checkpoint = parseSubmission(args.checkpointJson)
    } catch (error) {
      throw new ConvexError(errorMessage(error))
    }

    const proofId = proofSlug()
    await ctx.runMutation(internal.proofs.reserve, {
      proofId,
      ownerKey: caller.owner,
      checkpointId: checkpoint.id,
      weightsHash: checkpoint.weightsHash,
      checkpointSha256: await canonicalSha256(checkpoint),
      checkpointJson: args.checkpointJson,
      seed: randomInt(0, 2 ** 31),
    })
    await ctx.scheduler.runAfter(0, internal.proofRun.process, { proofId })
    return { proofId, status: 'queued' }
  },
})

/** Process one proof job. Safe to re-enter while active: completed jobs return immediately and Walrus resume state is persisted. */
export const process = internalAction({
  args: { proofId: v.string() },
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    const row = await ctx.runQuery(internal.proofs.getInternal, { proofId: args.proofId })
    if (!row || row.status === 'live' || row.status === 'failed') return null

    const leaseId = randomBytes(9).toString('base64url')
    const claimed = await ctx.runMutation(internal.proofs.claim, { proofId: args.proofId, leaseId })
    if (!claimed) return null
    const heartbeatTimer = setInterval(() => {
      void ctx.runMutation(internal.proofs.heartbeat, { proofId: args.proofId, leaseId }).catch(() => {})
    }, 45_000)
    heartbeatTimer.unref?.()

    const requireLease = (ok: boolean, label: string) => {
      if (!ok) throw new Error(`proof-lease-lost:${label}`)
    }

    try {
      requireLease(await ctx.runMutation(internal.proofs.markStatus, { proofId: args.proofId, leaseId, status: 'certifying' }), 'certifying')

      const checkpoint = parseSubmission(row.checkpointJson)
      const context = await proofCourseContext()
      const opponent = SEASON_0_BASE_CHECKPOINT
      const match = runPublicCertificationMatch(
        { checkpoint },
        { checkpoint: opponent },
        context.rushBase,
        row.seed,
      )
      const built = await buildAgentProofPack({
        subject: checkpoint,
        opponent,
        match,
        context: {
          seed: row.seed,
          createdAt: new Date(row.createdAt).toISOString(),
          commitSha: nodeProcess.env.PROOF_PRODUCER_COMMIT ?? nodeProcess.env.VERCEL_GIT_COMMIT_SHA ?? null,
        },
      })
      const bytes = await encodeProofArtifact(built.canonical)
      const artifactSha256 = await sha256Hex(bytes)
      const packStorageId = await ctx.storage.store(new Blob([bytes as BlobPart], { type: 'application/gzip' }))

      const config = proofChainConfigFromEnv(nodeProcess.env, CLAWDY_PROOF_TESTNET_PACKAGE_ID, CLAWDY_PROOF_MAINNET_PACKAGE_ID)
      if (!proofChainConfigured(config) || !config.packageId || !config.publisherSecretKey) {
        throw new Error('proof-chain-not-configured')
      }
      const keypair = proofPublisherFromSecret(config.publisherSecretKey)
      const client = walrusClientForNetwork(config.network, config.maxUploadTipMist)
      const preflight = await preflightProofPublication({
        client,
        keypair,
        network: config.network,
        packageId: config.packageId,
        byteLength: bytes.byteLength,
        artifactSha256,
        checkpointSha256: built.pack.subject.checkpointSha256,
        weightsHash: built.pack.subject.weightsHash,
        walrusEpochs: config.walrusEpochs,
        maxWalCostBaseUnits: config.maxWalCostBaseUnits,
        maxUploadTipMist: config.maxUploadTipMist,
        maxEstimatedSuiMist: config.maxEstimatedSuiMist,
      })
      if (!preflight.ok) throw new Error(`proof-preflight-failed:${preflight.reasons.join(',')}`)

      requireLease(await ctx.runMutation(internal.proofs.markPackBuilt, {
        proofId: args.proofId,
        leaseId,
        packStorageId,
        artifactSha256,
        packBytes: bytes.byteLength,
        costEstimateJson: JSON.stringify(preflight),
        publisherAddress: preflight.publisherAddress,
        suiNetwork: config.network,
        suiPackageId: config.packageId,
      }), 'pack-built')

      const resume = row.walrusUploadStepJson ? parseResumableWriteBlobStep(row.walrusUploadStepJson) : undefined
      const written = await writeWalrusBlobSigned({
        client,
        bytes,
        signer: keypair,
        epochs: config.walrusEpochs,
        owner: keypair.toSuiAddress(),
        resume,
        onStep: async step => {
          const stepJson = resumableWriteBlobStepJson(step)
          if (stepJson) {
            // Resume-state persistence is useful but must not abort an otherwise valid paid write.
            try {
              await ctx.runMutation(internal.proofs.markWalrusStep, { proofId: args.proofId, leaseId, stepJson })
            } catch {
              // The final readback/digest check remains authoritative.
            }
          }
        },
      })

      await readbackProofBytes(written.blobId, config.network, artifactSha256)
      const blobUrl = `${WALRUS_AGGREGATOR_HOST[config.network]}/v1/blobs/${encodeURIComponent(written.blobId)}`
      requireLease(await ctx.runMutation(internal.proofs.markWalrusStored, {
        proofId: args.proofId,
        leaseId,
        walrusBlobId: written.blobId,
        walrusBlobObjectId: written.blobObjectId,
        walrusBlobUrl: blobUrl,
        walrusEndEpoch: written.endEpoch,
      }), 'walrus-stored')

      const anchor = await executeProofAnchor(client, keypair, {
        packageId: config.packageId,
        artifactSha256,
        checkpointSha256: built.pack.subject.checkpointSha256,
        weightsHash: built.pack.subject.weightsHash,
        walrusBlobId: written.blobId,
        schemaVersion: built.pack.schemaVersion,
        createdAtMs: row.createdAt,
      })
      requireLease(await ctx.runMutation(internal.proofs.markLive, {
        proofId: args.proofId,
        leaseId,
        suiTransactionDigest: anchor.digest,
        suiProofObjectId: anchor.proofObjectId,
      }), 'live')
    } catch (error) {
      try {
        await ctx.runMutation(internal.proofs.fail, { proofId: args.proofId, leaseId, error: errorMessage(error) })
      } catch {
        // A lost/expired lease means the sweep is now responsible for the terminal timeout state.
      }
    } finally {
      clearInterval(heartbeatTimer)
    }
    return null
  },
})
