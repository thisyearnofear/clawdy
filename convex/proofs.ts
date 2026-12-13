import { ConvexError, v } from 'convex/values'
import { internal } from './_generated/api'
import { internalMutation, internalQuery, query } from './_generated/server'
import type { Doc } from './_generated/dataModel'
import { CLAWDY_PROOF_MAINNET_PACKAGE_ID, CLAWDY_PROOF_TESTNET_PACKAGE_ID } from '../services/proofNetworks'

/**
 * Agent-proof publication state/index tables. The public evidence is Walrus +
 * Sui; Convex only makes the asynchronous pipeline observable and retryable.
 * Never return checkpointJson, owner keys, upload resume state, wallet balances,
 * or rate-limit internals from public queries.
 */

const ACTIVE_STATUSES = ['queued', 'certifying', 'uploading', 'anchoring'] as const
const PROOF_JOB_TIMEOUT_MS = 12 * 60 * 1000
const PROOF_LEASE_MS = 120 * 1000

function integerEnv(name: string, fallback: number, minimum: number, maximum: number): number {
  const raw = process.env[name]
  if (raw === undefined || raw.trim() === '') return fallback
  const parsed = Number(raw)
  if (!Number.isSafeInteger(parsed) || parsed < minimum || parsed > maximum) return fallback
  return parsed
}

function perOwnerWindowMs(): number {
  return integerEnv('PROOF_PUBLICATION_PER_OWNER_MS', 10 * 60 * 1000, 60 * 1000, 24 * 60 * 60 * 1000)
}

function globalDailyCap(): number {
  return integerEnv('PROOF_PUBLICATION_GLOBAL_DAILY_CAP', 12, 1, 200)
}

function publicJob(row: Doc<'proofJobs'>) {
  return {
    proofId: row.proofId,
    checkpointId: row.checkpointId,
    weightsHash: row.weightsHash,
    checkpointSha256: row.checkpointSha256,
    status: row.status,
    artifactSha256: row.artifactSha256 ?? null,
    packBytes: row.packBytes ?? null,
    walrusBlobId: row.walrusBlobId ?? null,
    walrusBlobObjectId: row.walrusBlobObjectId ?? null,
    walrusBlobUrl: row.walrusBlobUrl ?? null,
    walrusEndEpoch: row.walrusEndEpoch ?? null,
    suiNetwork: row.suiNetwork ?? null,
    suiPackageId: row.suiPackageId ?? null,
    suiTransactionDigest: row.suiTransactionDigest ?? null,
    suiProofObjectId: row.suiProofObjectId ?? null,
    publisherAddress: row.publisherAddress ?? null,
    error: row.error ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

const publicJobV = v.object({
  proofId: v.string(),
  checkpointId: v.string(),
  weightsHash: v.string(),
  checkpointSha256: v.string(),
  status: v.union(
    v.literal('queued'),
    v.literal('certifying'),
    v.literal('uploading'),
    v.literal('anchoring'),
    v.literal('live'),
    v.literal('failed'),
  ),
  artifactSha256: v.union(v.string(), v.null()),
  packBytes: v.union(v.number(), v.null()),
  walrusBlobId: v.union(v.string(), v.null()),
  walrusBlobObjectId: v.union(v.string(), v.null()),
  walrusBlobUrl: v.union(v.string(), v.null()),
  walrusEndEpoch: v.union(v.number(), v.null()),
  suiNetwork: v.union(v.string(), v.null()),
  suiPackageId: v.union(v.string(), v.null()),
  suiTransactionDigest: v.union(v.string(), v.null()),
  suiProofObjectId: v.union(v.string(), v.null()),
  publisherAddress: v.union(v.string(), v.null()),
  error: v.union(v.string(), v.null()),
  createdAt: v.number(),
  updatedAt: v.number(),
})


function leaseOwned(row: Doc<'proofJobs'>, leaseId: string): boolean {
  return row.leaseId === leaseId && typeof row.leaseUntil === 'number' && row.leaseUntil > Date.now()
}

/** Public feature flag for the publish ceremony. It exposes only the package id/network, never key material. */
export const availability = query({
  args: {},
  returns: v.object({
    configured: v.boolean(),
    network: v.union(v.literal('testnet'), v.literal('mainnet')),
    packageId: v.union(v.string(), v.null()),
  }),
  handler: async () => {
    const network: 'testnet' | 'mainnet' = process.env.PROOF_PUBLICATION_NETWORK === 'mainnet' ? 'mainnet' : 'testnet'
    const packageId = process.env.PROOF_PUBLICATION_PACKAGE_ID ?? (network === 'testnet' ? CLAWDY_PROOF_TESTNET_PACKAGE_ID : CLAWDY_PROOF_MAINNET_PACKAGE_ID)
    return {
      configured: packageId !== null && typeof process.env.PROOF_PUBLISHER_PRIVATE_KEY === 'string' && process.env.PROOF_PUBLISHER_PRIVATE_KEY.length > 0,
      network,
      packageId,
    }
  },
})

export const get = query({
  args: { proofId: v.string() },
  returns: v.union(publicJobV, v.null()),
  handler: async (ctx, args) => {
    const row = await ctx.db.query('proofJobs').withIndex('by_proof', q => q.eq('proofId', args.proofId)).unique()
    return row ? publicJob(row) : null
  },
})

/** Guest keys are client capabilities rather than strong identity, but this is enough for a browser to recover its own recent job. */
export const latestForOwner = query({
  args: { ownerKey: v.string() },
  returns: v.union(publicJobV, v.null()),
  handler: async (ctx, args) => {
    if (!/^(guest|user):[A-Za-z0-9|._:-]{4,160}$/.test(args.ownerKey)) return null
    const rows = await ctx.db
      .query('proofJobs')
      .withIndex('by_owner_created', q => q.eq('ownerKey', args.ownerKey))
      .order('desc')
      .take(1)
    return rows[0] ? publicJob(rows[0]) : null
  },
})

export const getInternal = internalQuery({
  args: { proofId: v.string() },
  handler: async (ctx, args) => await ctx.db.query('proofJobs').withIndex('by_proof', q => q.eq('proofId', args.proofId)).unique(),
})

/** Atomically applies per-key/global caps and creates the queued job. */
export const reserve = internalMutation({
  args: {
    proofId: v.string(),
    ownerKey: v.string(),
    checkpointId: v.string(),
    weightsHash: v.string(),
    checkpointSha256: v.string(),
    checkpointJson: v.string(),
    seed: v.number(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const now = Date.now()
    const mine = await ctx.db
      .query('proofJobs')
      .withIndex('by_owner_created', q => q.eq('ownerKey', args.ownerKey))
      .order('desc')
      .take(10)
    if (mine.some(row => (ACTIVE_STATUSES as readonly string[]).includes(row.status))) {
      throw new ConvexError('proof-already-active')
    }

    const recent = await ctx.db
      .query('proofAttempts')
      .withIndex('by_owner_at', q => q.eq('ownerKey', args.ownerKey).gt('at', now - perOwnerWindowMs()))
      .first()
    if (recent) throw new ConvexError('proof-rate-limited')

    const cap = globalDailyCap()
    const globalAttempts = await ctx.db
      .query('proofAttempts')
      .withIndex('by_at', q => q.gt('at', now - 24 * 60 * 60 * 1000))
      .take(cap)
    if (globalAttempts.length >= cap) throw new ConvexError('proof-global-cap')

    await ctx.db.insert('proofAttempts', { ownerKey: args.ownerKey, at: now })
    await ctx.db.insert('proofJobs', {
      proofId: args.proofId,
      ownerKey: args.ownerKey,
      checkpointId: args.checkpointId,
      weightsHash: args.weightsHash,
      checkpointSha256: args.checkpointSha256,
      checkpointJson: args.checkpointJson,
      seed: args.seed,
      status: 'queued',
      createdAt: now,
      updatedAt: now,
      deadline: now + PROOF_JOB_TIMEOUT_MS,
    })
    return null
  },
})

/** Claim the exclusive processing lease for one active proof job. The lease is what prevents a cron restart from duplicating paid Walrus/Sui writes. */
export const claim = internalMutation({
  args: { proofId: v.string(), leaseId: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db.query('proofJobs').withIndex('by_proof', q => q.eq('proofId', args.proofId)).unique()
    if (!row || row.status === 'live' || row.status === 'failed') return false
    const now = Date.now()
    if (row.leaseUntil && row.leaseUntil > now && row.leaseId !== args.leaseId) return false
    await ctx.db.patch(row._id, { leaseId: args.leaseId, leaseUntil: now + PROOF_LEASE_MS, updatedAt: now })
    return true
  },
})

export const heartbeat = internalMutation({
  args: { proofId: v.string(), leaseId: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db.query('proofJobs').withIndex('by_proof', q => q.eq('proofId', args.proofId)).unique()
    if (!row || row.status === 'live' || row.status === 'failed' || row.leaseId !== args.leaseId) return false
    const now = Date.now()
    await ctx.db.patch(row._id, { leaseUntil: now + PROOF_LEASE_MS, updatedAt: now })
    return true
  },
})

export const markStatus = internalMutation({
  args: {
    proofId: v.string(),
    leaseId: v.string(),
    status: v.union(v.literal('certifying'), v.literal('uploading'), v.literal('anchoring')),
  },
  handler: async (ctx, args) => {
    const row = await ctx.db.query('proofJobs').withIndex('by_proof', q => q.eq('proofId', args.proofId)).unique()
    if (!row || row.status === 'live' || row.status === 'failed' || !leaseOwned(row, args.leaseId)) return false
    await ctx.db.patch(row._id, { status: args.status, updatedAt: Date.now() })
    return true
  },
})

export const markPackBuilt = internalMutation({
  args: {
    proofId: v.string(),
    leaseId: v.string(),
    packStorageId: v.id('_storage'),
    artifactSha256: v.string(),
    packBytes: v.number(),
    costEstimateJson: v.string(),
    publisherAddress: v.string(),
    suiNetwork: v.string(),
    suiPackageId: v.string(),
  },
  handler: async (ctx, args) => {
    const row = await ctx.db.query('proofJobs').withIndex('by_proof', q => q.eq('proofId', args.proofId)).unique()
    if (!row || row.status === 'live' || row.status === 'failed' || !leaseOwned(row, args.leaseId)) return false
    await ctx.db.patch(row._id, {
      status: 'uploading',
      packStorageId: args.packStorageId,
      artifactSha256: args.artifactSha256,
      packBytes: args.packBytes,
      costEstimateJson: args.costEstimateJson,
      publisherAddress: args.publisherAddress,
      suiNetwork: args.suiNetwork,
      suiPackageId: args.suiPackageId,
      updatedAt: Date.now(),
    })
    return true
  },
})

export const markWalrusStep = internalMutation({
  args: { proofId: v.string(), leaseId: v.string(), stepJson: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db.query('proofJobs').withIndex('by_proof', q => q.eq('proofId', args.proofId)).unique()
    if (!row || row.status !== 'uploading' || !leaseOwned(row, args.leaseId)) return false
    await ctx.db.patch(row._id, { walrusUploadStepJson: args.stepJson, updatedAt: Date.now() })
    return true
  },
})

export const markWalrusStored = internalMutation({
  args: {
    proofId: v.string(),
    leaseId: v.string(),
    walrusBlobId: v.string(),
    walrusBlobObjectId: v.union(v.string(), v.null()),
    walrusBlobUrl: v.string(),
    walrusEndEpoch: v.union(v.number(), v.null()),
  },
  handler: async (ctx, args) => {
    const row = await ctx.db.query('proofJobs').withIndex('by_proof', q => q.eq('proofId', args.proofId)).unique()
    if (!row || row.status === 'live' || row.status === 'failed' || !leaseOwned(row, args.leaseId)) return false
    await ctx.db.patch(row._id, {
      status: 'anchoring',
      walrusBlobId: args.walrusBlobId,
      walrusBlobObjectId: args.walrusBlobObjectId ?? undefined,
      walrusBlobUrl: args.walrusBlobUrl,
      walrusEndEpoch: args.walrusEndEpoch ?? undefined,
      updatedAt: Date.now(),
    })
    return true
  },
})

export const markLive = internalMutation({
  args: {
    proofId: v.string(),
    leaseId: v.string(),
    suiTransactionDigest: v.string(),
    suiProofObjectId: v.union(v.string(), v.null()),
  },
  handler: async (ctx, args) => {
    const row = await ctx.db.query('proofJobs').withIndex('by_proof', q => q.eq('proofId', args.proofId)).unique()
    if (!row || row.status === 'live' || row.status === 'failed' || !leaseOwned(row, args.leaseId)) return false
    await ctx.db.patch(row._id, {
      status: 'live',
      suiTransactionDigest: args.suiTransactionDigest,
      suiProofObjectId: args.suiProofObjectId ?? undefined,
      error: undefined,
      leaseId: undefined,
      leaseUntil: undefined,
      updatedAt: Date.now(),
    })
    return true
  },
})

export const fail = internalMutation({
  args: { proofId: v.string(), leaseId: v.string(), error: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db.query('proofJobs').withIndex('by_proof', q => q.eq('proofId', args.proofId)).unique()
    if (!row || row.status === 'live' || row.status === 'failed' || !leaseOwned(row, args.leaseId)) return false
    await ctx.db.patch(row._id, { status: 'failed', error: args.error.slice(0, 300), leaseId: undefined, leaseUntil: undefined, updatedAt: Date.now() })
    return true
  },
})

/** Restart quiet active jobs and fail jobs beyond the action deadline. */
export const sweep = internalMutation({
  args: {},
  handler: async ctx => {
    const now = Date.now()
    let restarted = 0
    let expired = 0
    for (const status of ACTIVE_STATUSES) {
      const rows = await ctx.db.query('proofJobs').withIndex('by_status', q => q.eq('status', status)).collect()
      for (const row of rows) {
        if (row.deadline < now) {
          await ctx.db.patch(row._id, { status: 'failed', error: 'proof-timeout', leaseId: undefined, leaseUntil: undefined, updatedAt: now })
          expired++
          continue
        }
        if (row.leaseUntil && row.leaseUntil > now) continue
        // Multiple sweeps may schedule a wake-up, but only one invocation can claim the lease.
        await ctx.scheduler.runAfter(0, internal.proofRun.process, { proofId: row.proofId })
        restarted++
      }
    }
    return { restarted, expired }
  },
})
