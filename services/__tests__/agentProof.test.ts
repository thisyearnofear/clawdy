import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ARENA_WORLD } from '../arenaCourse'
import { buildAgentProofPack, canonicalJson, type AgentProofPack } from '../agentProof'
import { buildLadderContext, runPublicCertificationMatch, type MatchResult } from '../ladderRunner'
import { SEASON_0_BASE_CHECKPOINT } from '../policyModel'
import { verifyAgentProofPack, verifyArtifactBytes } from '../proofVerification'
import { isEvaluationScenario } from '../arenaScenarios'
import { SEASON_0_STARTER_CHECKPOINT } from '../starterCheckpoint'

const collider = () => new Uint8Array(readFileSync(resolve(process.cwd(), 'public/terrain/sandstone-basin.glb')))

describe('canonical-json.v1', () => {
  it('sorts object keys recursively and omits undefined object properties', () => {
    const first = canonicalJson({ b: [{ d: 1, a: 2 }], a: { z: true, y: undefined } })
    const second = canonicalJson({ a: { z: true }, b: [{ a: 2, d: 1 }] })
    expect(first).toBe(second)
    expect(first).toBe('{"a":{"z":true},"b":[{"a":2,"d":1}]}')
  })

  it('rejects non-finite numbers instead of silently changing evidence', () => {
    expect(() => canonicalJson({ bad: Number.NaN })).toThrow('non-finite')
    expect(() => canonicalJson({ bad: Number.POSITIVE_INFINITY })).toThrow('non-finite')
  })
})

describe('agent proof packs', () => {
  let match: MatchResult
  let built: Awaited<ReturnType<typeof buildAgentProofPack>>
  let pack: AgentProofPack

  beforeAll(async () => {
    const context = await buildLadderContext(collider())
    match = runPublicCertificationMatch(
      { checkpoint: SEASON_0_STARTER_CHECKPOINT },
      { checkpoint: SEASON_0_BASE_CHECKPOINT },
      context.rushBase,
      777,
    )
    built = await buildAgentProofPack({
      subject: SEASON_0_STARTER_CHECKPOINT,
      opponent: SEASON_0_BASE_CHECKPOINT,
      match,
      context: {
        seed: 777,
        createdAt: '2026-12-10T00:00:00.000Z',
        commitSha: 'test-commit',
        colliderSha256: ARENA_WORLD.colliderSha256,
      },
    })
    pack = JSON.parse(built.canonical) as AgentProofPack
  }, 60_000)

  it('uses a public practice certification variant, not hidden evaluation material', () => {
    expect(match.recordings).toHaveLength(2)
    expect(match.recordings[0].scenario.split).toBe('practice')
    expect(match.recordings[1].scenario.split).toBe('practice')
    expect(match.recordings[0].scenario.id).toContain('sandstone-rush-train-777')
    expect(isEvaluationScenario(match.recordings[0].scenario.id)).toBe(false)
    expect(pack.certification.scenarioSplit).toBe('practice')
  })

  it('verifies artifact digests, replay consistency, policy reproduction, and result', async () => {
    const report = await verifyAgentProofPack(pack)
    expect(report.passed).toBe(true)
    expect(report.canonicalPackSha256).toBe(built.canonicalPackSha256)
    expect(report.checks.every(check => check.passed)).toBe(true)
    expect(report.checks.map(check => check.id)).toEqual(expect.arrayContaining([
      'subject-checkpoint-digest',
      'opponent-checkpoint-digest',
      'side-0-replay',
      'side-1-replay',
      'side-0-policy-reproduction',
      'side-1-policy-reproduction',
      'certification-result',
    ]))
  }, 60_000)

  it('verifies exact stored artifact bytes against the canonical anchor digest', async () => {
    const bytes = new TextEncoder().encode(built.canonical)
    const check = await verifyArtifactBytes(bytes, built.canonicalPackSha256)
    expect(check.passed).toBe(true)
  })

  it('fails when one checkpoint weight is tampered with', async () => {
    const tampered = JSON.parse(built.canonical) as AgentProofPack
    tampered.subject.checkpoint.weights.hidden1.weights[0][0] += 0.001
    const report = await verifyAgentProofPack(tampered)
    expect(report.passed).toBe(false)
    expect(report.checks.find(check => check.id === 'subject-checkpoint-digest')?.passed).toBe(false)
  }, 60_000)

  it('fails when one recorded action is tampered with', async () => {
    const tampered = JSON.parse(built.canonical) as AgentProofPack
    const request = tampered.certification.recordings[0].recording.batches[0]?.requests[0]
    expect(request).toBeDefined()
    if (request?.action?.type === 'move') {
      request.action.edgeId = request.action.edgeId === 'tampered-edge' ? 'tampered-edge-2' : 'tampered-edge'
    } else if (request) {
      request.action = { type: 'wait' }
    }
    const report = await verifyAgentProofPack(tampered)
    expect(report.passed).toBe(false)
    expect(report.checks.some(check => !check.passed && (
      check.id === 'side-0-recording-digest' || check.id === 'side-0-replay' || check.id === 'side-0-policy-reproduction'
    ))).toBe(true)
  }, 60_000)

  it('fails when the result summary is tampered with', async () => {
    const tampered = JSON.parse(built.canonical) as AgentProofPack
    tampered.certification.result.banked.subject += 1
    const report = await verifyAgentProofPack(tampered)
    expect(report.passed).toBe(false)
    expect(report.checks.find(check => check.id === 'certification-result')?.passed).toBe(false)
  }, 60_000)

  it('rejects proof packs that point at hidden evaluation scenarios', async () => {
    const tampered = JSON.parse(built.canonical) as AgentProofPack
    tampered.certification.scenarioId = 'sandstone-rush-hidden-999'
    const report = await verifyAgentProofPack(tampered)
    expect(report.passed).toBe(false)
    expect(report.checks.find(check => check.id === 'shape')?.passed).toBe(false)
    expect(report.checks.find(check => check.id === 'shape')?.detail).toContain('hidden/evaluation')
  })
})
