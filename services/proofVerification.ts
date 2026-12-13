import { ArenaRunner } from './arenaPolicy'
import { replayArenaEpisode } from './arenaReplay'
import {
  canonicalJson,
  canonicalSha256,
  sha256Hex,
  validateAgentProofPackShape,
  type AgentProofPack,
  type ProofRecordingEvidence,
} from './agentProof'
import { computeWeightsHash, validateCheckpoint, type PolicyCheckpoint } from './policyModel'

export interface AgentProofVerificationCheck {
  id: string
  label: string
  passed: boolean
  detail?: string
}

export interface AgentProofVerificationReport {
  passed: boolean
  canonicalPackSha256: string | null
  checks: AgentProofVerificationCheck[]
  pack: AgentProofPack | null
}

function pass(id: string, label: string, detail?: string): AgentProofVerificationCheck {
  return { id, label, passed: true, detail }
}

function fail(id: string, label: string, detail?: string): AgentProofVerificationCheck {
  return { id, label, passed: false, detail }
}

function rerunRecording(evidence: ProofRecordingEvidence, subject: PolicyCheckpoint, opponent: PolicyCheckpoint) {
  const championCheckpoint = evidence.champion === 'subject' ? subject : opponent
  const rivalCheckpoint = evidence.champion === 'subject' ? opponent : subject
  validateCheckpoint(championCheckpoint)
  validateCheckpoint(rivalCheckpoint)
  const scenario = evidence.recording.scenario
  const runner = new ArenaRunner(
    scenario,
    {
      champion: { strategy: 'learned', checkpoint: championCheckpoint },
      rival: { strategy: 'learned', checkpoint: rivalCheckpoint },
    },
    undefined,
    { record: true },
  )
  runner.advanceTicks(scenario.durationTicks)
  return runner.recording()
}

function finalBanked(recording: ProofRecordingEvidence['recording'], agentId: 'champion' | 'rival'): number {
  const final = recording.checkpoints.at(-1)?.state
  const agent = final?.agents.find(candidate => candidate.id === agentId)
  if (!agent) throw new Error(`missing final ${agentId} agent`)
  return agent.banked
}

/**
 * Independent local verification of a proof pack object. This verifies artifact
 * digests, replay-internal consistency, and whether the packed checkpoints
 * reproduce the recorded actions/state exactly under the committed runner.
 * It deliberately performs no chain or Walrus network reads; those adapters
 * supply bytes/object digests to the CLI and UI layers.
 */
export async function verifyAgentProofPack(input: unknown): Promise<AgentProofVerificationReport> {
  const checks: AgentProofVerificationCheck[] = []
  let pack: AgentProofPack | null = null
  let canonicalPackSha256: string | null = null

  try {
    validateAgentProofPackShape(input)
    pack = input
    checks.push(pass('shape', 'proof pack schema and publication-safety shape'))
  } catch (error) {
    checks.push(fail('shape', 'proof pack schema and publication-safety shape', error instanceof Error ? error.message : String(error)))
    return { passed: false, canonicalPackSha256, checks, pack }
  }

  try {
    canonicalPackSha256 = await canonicalSha256(pack)
    checks.push(pass('canonical-digest', 'canonical pack digest computed', canonicalPackSha256))
  } catch (error) {
    checks.push(fail('canonical-digest', 'canonical pack digest computed', error instanceof Error ? error.message : String(error)))
  }

  for (const [role, evidence] of [['subject', pack.subject], ['opponent', pack.opponent]] as const) {
    const id = `${role}-checkpoint-digest`
    try {
      const actual = await canonicalSha256(evidence.checkpoint)
      if (actual !== evidence.checkpointSha256) throw new Error(`declared ${evidence.checkpointSha256}, recomputed ${actual}`)
      checks.push(pass(id, `${role} checkpoint SHA-256 matches embedded bytes`, actual))
    } catch (error) {
      checks.push(fail(id, `${role} checkpoint SHA-256 matches embedded bytes`, error instanceof Error ? error.message : String(error)))
    }

    const legacyId = `${role}-weights-hash`
    try {
      const actual = computeWeightsHash(evidence.checkpoint.weights)
      if (actual !== evidence.weightsHash || actual !== evidence.checkpoint.weightsHash) {
        throw new Error(`declared ${evidence.weightsHash}, checkpoint ${evidence.checkpoint.weightsHash}, recomputed ${actual}`)
      }
      checks.push(pass(legacyId, `${role} legacy weights hash is internally consistent`, actual))
    } catch (error) {
      checks.push(fail(legacyId, `${role} legacy weights hash is internally consistent`, error instanceof Error ? error.message : String(error)))
    }
  }

  const finalBankedAggregate = { subject: 0, opponent: 0 }
  for (const evidence of pack.certification.recordings) {
    const replayId = `side-${evidence.side}-replay`
    try {
      const replay = replayArenaEpisode(evidence.recording)
      if (replay.divergedAt !== null) throw new Error(`recorded replay diverges at tick ${replay.divergedAt}`)
      checks.push(pass(replayId, `side ${evidence.side} recorded actions re-simulate cleanly`))
    } catch (error) {
      checks.push(fail(replayId, `side ${evidence.side} recorded actions re-simulate cleanly`, error instanceof Error ? error.message : String(error)))
    }

    const digestId = `side-${evidence.side}-recording-digest`
    try {
      const actual = await canonicalSha256(evidence.recording)
      if (actual !== evidence.recordingSha256) throw new Error(`declared ${evidence.recordingSha256}, recomputed ${actual}`)
      checks.push(pass(digestId, `side ${evidence.side} recording SHA-256 matches embedded bytes`, actual))
    } catch (error) {
      checks.push(fail(digestId, `side ${evidence.side} recording SHA-256 matches embedded bytes`, error instanceof Error ? error.message : String(error)))
    }

    const policyId = `side-${evidence.side}-policy-reproduction`
    try {
      const reproduced = rerunRecording(evidence, pack.subject.checkpoint, pack.opponent.checkpoint)
      const expectedCanonical = canonicalJson(evidence.recording)
      const actualCanonical = canonicalJson(reproduced)
      if (actualCanonical !== expectedCanonical) throw new Error('packed checkpoints do not reproduce the recorded match exactly')
      checks.push(pass(policyId, `side ${evidence.side} frozen checkpoints reproduce the recorded match`))
    } catch (error) {
      checks.push(fail(policyId, `side ${evidence.side} frozen checkpoints reproduce the recorded match`, error instanceof Error ? error.message : String(error)))
    }

    try {
      const champion = evidence.champion
      const rival = champion === 'subject' ? 'opponent' : 'subject'
      finalBankedAggregate[champion] += finalBanked(evidence.recording, 'champion')
      finalBankedAggregate[rival] += finalBanked(evidence.recording, 'rival')
    } catch (error) {
      checks.push(fail(`side-${evidence.side}-result-read`, `side ${evidence.side} final result is readable`, error instanceof Error ? error.message : String(error)))
    }
  }

  const resultId = 'certification-result'
  try {
    const expected = pack.certification.result.banked
    if (finalBankedAggregate.subject !== expected.subject || finalBankedAggregate.opponent !== expected.opponent) {
      throw new Error(`declared subject/opponent ${expected.subject}/${expected.opponent}, recomputed ${finalBankedAggregate.subject}/${finalBankedAggregate.opponent}`)
    }
    const margin = finalBankedAggregate.subject - finalBankedAggregate.opponent
    const winner = margin === 0 ? null : margin > 0 ? 'subject' : 'opponent'
    if (margin !== pack.certification.result.margin || winner !== pack.certification.result.winner) {
      throw new Error('declared winner/margin does not match recomputed result')
    }
    checks.push(pass(resultId, 'certification result matches final recording state'))
  } catch (error) {
    checks.push(fail(resultId, 'certification result matches final recording state', error instanceof Error ? error.message : String(error)))
  }

  return {
    passed: checks.every(check => check.passed),
    canonicalPackSha256,
    checks,
    pack,
  }
}

/** Compare a canonical artifact digest with the exact bytes supplied by storage. */
export async function verifyArtifactBytes(bytes: Uint8Array, expectedCanonicalSha256: string): Promise<AgentProofVerificationCheck> {
  const rawSha256 = await sha256Hex(bytes)
  try {
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as unknown
    const canonical = await canonicalSha256(parsed)
    if (canonical !== expectedCanonicalSha256) {
      return fail('artifact-bytes', 'stored artifact canonical digest matches anchor', `expected ${expectedCanonicalSha256}, canonical ${canonical}, raw ${rawSha256}`)
    }
    return pass('artifact-bytes', 'stored artifact canonical digest matches anchor', rawSha256 === canonical ? rawSha256 : `canonical ${canonical}; stored bytes hash ${rawSha256}`)
  } catch (error) {
    return fail('artifact-bytes', 'stored artifact canonical digest matches anchor', error instanceof Error ? error.message : String(error))
  }
}
