import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { convexTest } from 'convex-test'
import { api, internal } from '../_generated/api'
import schema from '../schema'
import { modules } from '../test.setup'

function reserveArgs(overrides: Record<string, unknown> = {}) {
  return {
    proofId: `proof-${Math.random().toString(36).slice(2)}`,
    ownerKey: 'guest:guest-testowner',
    checkpointId: 'checkpoint-1',
    weightsHash: 'weights-hash',
    checkpointSha256: '00'.repeat(32),
    checkpointJson: '{"checkpoint":true}',
    seed: 123,
    ...overrides,
  }
}

describe('proof publication state', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv('PROOF_PUBLICATION_PER_OWNER_MS', '600000')
    vi.stubEnv('PROOF_PUBLICATION_GLOBAL_DAILY_CAP', '3')
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it('reserves one active job per owner and exposes only public proof metadata', async () => {
    const t = convexTest(schema, modules)
    const args = reserveArgs({ proofId: 'proof-public' })
    await t.mutation(internal.proofs.reserve, args)
    await expect(t.mutation(internal.proofs.reserve, reserveArgs({ proofId: 'proof-second' }))).rejects.toThrow('proof-already-active')

    const publicRow = await t.query(api.proofs.get, { proofId: 'proof-public' })
    expect(publicRow).toMatchObject({
      proofId: 'proof-public',
      checkpointId: 'checkpoint-1',
      status: 'queued',
      walrusBlobId: null,
      suiTransactionDigest: null,
    })
    expect(JSON.stringify(publicRow)).not.toContain('checkpointJson')
    expect(JSON.stringify(publicRow)).not.toContain('guest-testowner')
    expect(publicRow).not.toHaveProperty('ownerKey')
    expect(publicRow).not.toHaveProperty('checkpointJson')
    expect(publicRow).not.toHaveProperty('costEstimateJson')
    expect(publicRow).not.toHaveProperty('walrusUploadStepJson')
  })

  it('keeps the per-owner attempt reservation even after failure, bounding paid retries', async () => {
    const t = convexTest(schema, modules)
    await t.mutation(internal.proofs.reserve, reserveArgs({ proofId: 'proof-fails' }))
    expect(await t.mutation(internal.proofs.claim, { proofId: 'proof-fails', leaseId: 'lease-fails' })).toBe(true)
    await t.mutation(internal.proofs.fail, { proofId: 'proof-fails', leaseId: 'lease-fails', error: 'proof-chain-not-configured' })
    await expect(t.mutation(internal.proofs.reserve, reserveArgs({ proofId: 'proof-retry' }))).rejects.toThrow('proof-rate-limited')
    vi.setSystemTime(Date.now() + 600_001)
    await t.mutation(internal.proofs.reserve, reserveArgs({ proofId: 'proof-retry' }))
  })

  it('enforces the global rolling-day cap independently of guest keys', async () => {
    const t = convexTest(schema, modules)
    await t.mutation(internal.proofs.reserve, reserveArgs({ proofId: 'p1', ownerKey: 'guest:guest-a' }))
    await t.mutation(internal.proofs.reserve, reserveArgs({ proofId: 'p2', ownerKey: 'guest:guest-b' }))
    await t.mutation(internal.proofs.reserve, reserveArgs({ proofId: 'p3', ownerKey: 'guest:guest-c' }))
    await expect(t.mutation(internal.proofs.reserve, reserveArgs({ proofId: 'p4', ownerKey: 'guest:guest-d' }))).rejects.toThrow('proof-global-cap')
  })

  it('sweep restarts quiet active jobs and expires jobs beyond the deadline', async () => {
    const t = convexTest(schema, modules)
    const now = Date.now()
    await t.run(ctx => ctx.db.insert('proofJobs', {
      ...reserveArgs({ proofId: 'proof-quiet' }),
      status: 'uploading',
      createdAt: now - 300_000,
      updatedAt: now - 120_000,
      deadline: now + 300_000,
    }))
    await t.run(ctx => ctx.db.insert('proofJobs', {
      ...reserveArgs({ proofId: 'proof-expired' }),
      status: 'anchoring',
      createdAt: now - 800_000,
      updatedAt: now - 120_000,
      deadline: now - 1_000,
    }))
    expect(await t.mutation(internal.proofs.sweep, {})).toEqual({ restarted: 1, expired: 1 })
    expect((await t.query(api.proofs.get, { proofId: 'proof-expired' }))).toMatchObject({ status: 'failed', error: 'proof-timeout' })
    expect((await t.query(api.proofs.get, { proofId: 'proof-quiet' }))?.status).toBe('uploading')
  })

  it('does not let a late failure overwrite a live proof', async () => {
    const t = convexTest(schema, modules)
    await t.mutation(internal.proofs.reserve, reserveArgs({ proofId: 'proof-live' }))
    expect(await t.mutation(internal.proofs.claim, { proofId: 'proof-live', leaseId: 'lease-live' })).toBe(true)
    expect(await t.mutation(internal.proofs.markLive, {
      proofId: 'proof-live',
      leaseId: 'lease-live',
      suiTransactionDigest: 'digest',
      suiProofObjectId: null,
    })).toBe(true)
    expect(await t.mutation(internal.proofs.fail, { proofId: 'proof-live', leaseId: 'lease-live', error: 'late error' })).toBe(false)
    expect((await t.query(api.proofs.get, { proofId: 'proof-live' }))).toMatchObject({ status: 'live', error: null })
  })

  it('leases paid publication work so cron cannot duplicate an active write', async () => {
    const t = convexTest(schema, modules)
    await t.mutation(internal.proofs.reserve, reserveArgs({ proofId: 'proof-lease' }))
    expect(await t.mutation(internal.proofs.claim, { proofId: 'proof-lease', leaseId: 'lease-a' })).toBe(true)
    expect(await t.mutation(internal.proofs.claim, { proofId: 'proof-lease', leaseId: 'lease-b' })).toBe(false)
    expect(await t.mutation(internal.proofs.markStatus, { proofId: 'proof-lease', leaseId: 'lease-b', status: 'certifying' })).toBe(false)
    expect(await t.mutation(internal.proofs.heartbeat, { proofId: 'proof-lease', leaseId: 'lease-a' })).toBe(true)

    vi.setSystemTime(Date.now() + 120_001)
    expect(await t.mutation(internal.proofs.claim, { proofId: 'proof-lease', leaseId: 'lease-b' })).toBe(true)
    expect(await t.mutation(internal.proofs.markStatus, { proofId: 'proof-lease', leaseId: 'lease-a', status: 'certifying' })).toBe(false)
    expect(await t.mutation(internal.proofs.markStatus, { proofId: 'proof-lease', leaseId: 'lease-b', status: 'certifying' })).toBe(true)
  })

})
