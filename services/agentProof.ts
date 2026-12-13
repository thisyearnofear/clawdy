import type { ArenaRecording } from './arenaEpisode'
import { isEvaluationScenario } from './arenaScenarios'
import { POLICY_SCHEMA_VERSION, validateCheckpoint, type CheckpointTrainingSummary, type PolicyCheckpoint } from './policyModel'

export const AGENT_PROOF_PACK_SCHEMA = 'clawdy-proof-pack.v1' as const
export const AGENT_PROOF_CANONICALIZATION = 'canonical-json.v1' as const

const SHA256_HEX = /^[0-9a-f]{64}$/

export interface ProofTrainingLineage {
  parentCheckpointId: string | null
  approvedExampleCount: number
  approvedExampleSha256: string[]
  doctrineName: string | null
}

export interface ProofCheckpointEvidence {
  checkpointId: string
  name: string
  schemaVersion: string
  weightsHash: string
  checkpointSha256: string
  parentCheckpointId: string | null
  trainingSummary: CheckpointTrainingSummary
  checkpoint: PolicyCheckpoint
}

export interface ProofRecordingEvidence {
  side: 0 | 1
  /** Which packed checkpoint occupied the recording's `champion` slot. */
  champion: 'subject' | 'opponent'
  recordingSha256: string
  recording: ArenaRecording
}

export interface AgentProofPack {
  schemaVersion: typeof AGENT_PROOF_PACK_SCHEMA
  canonicalizationVersion: typeof AGENT_PROOF_CANONICALIZATION
  createdAt: string
  producer: {
    product: 'clawdy'
    commitSha: string | null
  }
  environment: {
    rulesVersion: string
    physicsVersion: string | null
    colliderSha256: string | null
  }
  subject: ProofCheckpointEvidence
  opponent: ProofCheckpointEvidence
  lineage: ProofTrainingLineage
  certification: {
    kind: 'public-certification-match.v1'
    seed: number
    scenarioId: string
    scenarioSplit: 'practice'
    rulesVersion: string
    result: {
      winner: 'subject' | 'opponent' | null
      banked: { subject: number; opponent: number }
      margin: number
    }
    recordings: [ProofRecordingEvidence, ProofRecordingEvidence]
  }
  disclosure: {
    public: true
    attestationBoundary: string[]
    excluded: string[]
  }
}

/** Inputs not derivable from the match itself. Raw coaching notes are deliberately absent. */
export interface ProofPackContext {
  createdAt?: string
  commitSha?: string | null
  physicsVersion?: string | null
  colliderSha256?: string | null
  seed: number
  lineage?: Partial<ProofTrainingLineage>
}

export interface ProofMatchLike {
  winner: 'a' | 'b' | null
  banked: { a: number; b: number }
  margin: number
  recordings: [ArenaRecording, ArenaRecording]
  rulesVersion: string
}

function fail(message: string): never {
  throw new Error(`Invalid agent proof pack: ${message}`)
}

function assertPlainObject(value: unknown, label: string): asserts value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(`${label} must be an object`)
}

function assertExactKeys(value: Record<string, unknown>, keys: readonly string[], label: string) {
  const actual = Object.keys(value).sort()
  const expected = [...keys].sort()
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index])) {
    fail(`${label} keys must be exactly ${expected.join(', ')}`)
  }
}

function assertSha256(value: unknown, label: string): asserts value is string {
  if (typeof value !== 'string' || !SHA256_HEX.test(value)) fail(`${label} must be a lowercase SHA-256 hex digest`)
}

function assertString(value: unknown, label: string): asserts value is string {
  if (typeof value !== 'string' || value.length === 0) fail(`${label} must be a non-empty string`)
}

function assertNullableString(value: unknown, label: string): asserts value is string | null {
  if (value !== null && typeof value !== 'string') fail(`${label} must be a string or null`)
}

function assertFiniteNumber(value: unknown, label: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(`${label} must be a finite number`)
}

/**
 * Deterministic JSON encoding: object keys sorted recursively, undefined object
 * properties omitted (as in JSON), no functions, no non-finite numbers. This is not a general JSON canonicalization
 * standard; it is the explicit `canonical-json.v1` contract used by proof packs.
 */
export function canonicalizeJsonValue(value: unknown, path = '$'): unknown {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`Cannot canonicalize non-finite number at ${path}`)
    return value
  }
  if (Array.isArray(value)) {
    return value.map((item, index) => item === undefined ? null : canonicalizeJsonValue(item, `${path}[${index}]`))
  }
  if (typeof value === 'object') {
    const input = value as Record<string, unknown>
    const output: Record<string, unknown> = {}
    for (const key of Object.keys(input).sort()) {
      const item = input[key]
      if (item === undefined) continue
      output[key] = canonicalizeJsonValue(item, `${path}.${key}`)
    }
    return output
  }
  throw new Error(`Cannot canonicalize ${typeof value} at ${path}`)
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalizeJsonValue(value))
}

export async function sha256Hex(data: string | Uint8Array): Promise<string> {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource)
  return [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('')
}

export async function canonicalSha256(value: unknown): Promise<string> {
  return sha256Hex(canonicalJson(value))
}

export async function checkpointEvidence(checkpoint: PolicyCheckpoint): Promise<ProofCheckpointEvidence> {
  validateCheckpoint(checkpoint)
  return {
    checkpointId: checkpoint.id,
    name: checkpoint.name,
    schemaVersion: checkpoint.schemaVersion,
    weightsHash: checkpoint.weightsHash,
    checkpointSha256: await canonicalSha256(checkpoint),
    parentCheckpointId: checkpoint.parentCheckpointId,
    trainingSummary: checkpoint.trainingSummary,
    checkpoint,
  }
}

export async function recordingEvidence(recording: ArenaRecording, side: 0 | 1, champion: 'subject' | 'opponent'): Promise<ProofRecordingEvidence> {
  return {
    side,
    champion,
    recordingSha256: await canonicalSha256(recording),
    recording,
  }
}

function defaultLineage(subject: PolicyCheckpoint, override: Partial<ProofTrainingLineage> = {}): ProofTrainingLineage {
  return {
    parentCheckpointId: subject.parentCheckpointId,
    approvedExampleCount: 0,
    approvedExampleSha256: [],
    doctrineName: null,
    ...override,
  }
}

/**
 * Assemble the canonical proof object. The returned digest is computed over the
 * exact `canonical` string; the digest is deliberately outside the pack so the
 * bytes being anchored are self-contained and never circular.
 */
export async function buildAgentProofPack(args: {
  subject: PolicyCheckpoint
  opponent: PolicyCheckpoint
  match: ProofMatchLike
  context: ProofPackContext
}): Promise<{ pack: AgentProofPack; canonical: string; canonicalPackSha256: string }> {
  const [subject, opponent] = await Promise.all([
    checkpointEvidence(args.subject),
    checkpointEvidence(args.opponent),
  ])
  const recordings = await Promise.all([
    recordingEvidence(args.match.recordings[0], 0, 'subject'),
    recordingEvidence(args.match.recordings[1], 1, 'opponent'),
  ]) as [ProofRecordingEvidence, ProofRecordingEvidence]
  const scenarioId = args.match.recordings[0]?.scenario.id
  const pack: AgentProofPack = {
    schemaVersion: AGENT_PROOF_PACK_SCHEMA,
    canonicalizationVersion: AGENT_PROOF_CANONICALIZATION,
    createdAt: args.context.createdAt ?? new Date(0).toISOString(),
    producer: {
      product: 'clawdy',
      commitSha: args.context.commitSha ?? null,
    },
    environment: {
      rulesVersion: args.match.rulesVersion,
      physicsVersion: args.context.physicsVersion ?? null,
      colliderSha256: args.context.colliderSha256 ?? null,
    },
    subject,
    opponent,
    lineage: defaultLineage(args.subject, args.context.lineage),
    certification: {
      kind: 'public-certification-match.v1',
      seed: args.context.seed,
      scenarioId,
      scenarioSplit: 'practice',
      rulesVersion: args.match.rulesVersion,
      result: {
        winner: args.match.winner === null ? null : args.match.winner === 'a' ? 'subject' : 'opponent',
        banked: { subject: args.match.banked.a, opponent: args.match.banked.b },
        margin: args.match.margin,
      },
      recordings,
    },
    disclosure: {
      public: true,
      attestationBoundary: [
        'The pack anchors artifact integrity and public replay evidence.',
        'It does not cryptographically prove that the original training computation executed correctly.',
        'Hidden evaluation results are not independently reproducible unless their evidence is explicitly public.',
      ],
      excluded: [
        'raw coaching notes',
        'account identifiers and emails',
        'hidden evaluation seeds',
        'private held-out layouts',
        'server secrets and credentials',
      ],
    },
  }
  validateAgentProofPackShape(pack)
  const canonical = canonicalJson(pack)
  return { pack, canonical, canonicalPackSha256: await sha256Hex(canonical) }
}

function validateTrainingSummary(value: unknown, label: string): asserts value is CheckpointTrainingSummary {
  assertPlainObject(value, label)
  assertExactKeys(value, ['accuracy', 'datasetHash', 'epochs', 'loss', 'sampleCount'], label)
  assertFiniteNumber(value.accuracy, `${label}.accuracy`)
  assertString(value.datasetHash, `${label}.datasetHash`)
  assertFiniteNumber(value.epochs, `${label}.epochs`)
  assertFiniteNumber(value.loss, `${label}.loss`)
  assertFiniteNumber(value.sampleCount, `${label}.sampleCount`)
}

function validateCheckpointEvidence(value: unknown, label: string): asserts value is ProofCheckpointEvidence {
  assertPlainObject(value, label)
  assertExactKeys(value, ['checkpoint', 'checkpointId', 'checkpointSha256', 'name', 'parentCheckpointId', 'schemaVersion', 'trainingSummary', 'weightsHash'], label)
  assertString(value.checkpointId, `${label}.checkpointId`)
  assertString(value.name, `${label}.name`)
  assertString(value.schemaVersion, `${label}.schemaVersion`)
  if (value.schemaVersion !== POLICY_SCHEMA_VERSION) fail(`${label}.schemaVersion must be executable ${POLICY_SCHEMA_VERSION}`)
  assertString(value.weightsHash, `${label}.weightsHash`)
  assertSha256(value.checkpointSha256, `${label}.checkpointSha256`)
  assertNullableString(value.parentCheckpointId, `${label}.parentCheckpointId`)
  validateTrainingSummary(value.trainingSummary, `${label}.trainingSummary`)
  try {
    validateCheckpoint(value.checkpoint as PolicyCheckpoint)
  } catch (error) {
    fail(`${label}.checkpoint invalid: ${error instanceof Error ? error.message : String(error)}`)
  }
}

function validateRecordingEvidence(value: unknown, label: string): asserts value is ProofRecordingEvidence {
  assertPlainObject(value, label)
  assertExactKeys(value, ['champion', 'recording', 'recordingSha256', 'side'], label)
  if (value.side !== 0 && value.side !== 1) fail(`${label}.side must be 0 or 1`)
  if (value.champion !== 'subject' && value.champion !== 'opponent') fail(`${label}.champion must be subject or opponent`)
  assertSha256(value.recordingSha256, `${label}.recordingSha256`)
  assertPlainObject(value.recording, `${label}.recording`)
  const recording = value.recording as Partial<ArenaRecording>
  if (recording.schemaVersion !== 'arena-recording-v1') fail(`${label}.recording.schemaVersion must be arena-recording-v1`)
  assertString(recording.rulesVersion, `${label}.recording.rulesVersion`)
  assertString(recording.controllerVersion, `${label}.recording.controllerVersion`)
  assertPlainObject(recording.scenario, `${label}.recording.scenario`)
  if (recording.scenario?.split !== 'practice') fail(`${label}.recording.scenario.split must be practice`)
  if (typeof recording.scenario?.id !== 'string' || isEvaluationScenario(recording.scenario.id)) {
    fail(`${label}.recording.scenario.id must not be a hidden/evaluation scenario`)
  }
  if (!Number.isSafeInteger(recording.finalTick) || (recording.finalTick ?? -1) < 0) fail(`${label}.recording.finalTick invalid`)
  if (!Array.isArray(recording.batches)) fail(`${label}.recording.batches must be an array`)
  if (!Array.isArray(recording.checkpoints)) fail(`${label}.recording.checkpoints must be an array`)
}

/** Structural/publication-safety validation. Cryptographic and behavioral checks live in proofVerification. */
export function validateAgentProofPackShape(value: unknown): asserts value is AgentProofPack {
  assertPlainObject(value, 'pack')
  assertExactKeys(value, ['canonicalizationVersion', 'certification', 'createdAt', 'disclosure', 'environment', 'lineage', 'producer', 'schemaVersion', 'subject', 'opponent'], 'pack')
  if (value.schemaVersion !== AGENT_PROOF_PACK_SCHEMA) fail(`schemaVersion must be ${AGENT_PROOF_PACK_SCHEMA}`)
  if (value.canonicalizationVersion !== AGENT_PROOF_CANONICALIZATION) fail(`canonicalizationVersion must be ${AGENT_PROOF_CANONICALIZATION}`)
  assertString(value.createdAt, 'pack.createdAt')

  assertPlainObject(value.producer, 'pack.producer')
  assertExactKeys(value.producer, ['commitSha', 'product'], 'pack.producer')
  if (value.producer.product !== 'clawdy') fail('pack.producer.product must be clawdy')
  assertNullableString(value.producer.commitSha, 'pack.producer.commitSha')

  assertPlainObject(value.environment, 'pack.environment')
  assertExactKeys(value.environment, ['colliderSha256', 'physicsVersion', 'rulesVersion'], 'pack.environment')
  assertString(value.environment.rulesVersion, 'pack.environment.rulesVersion')
  assertNullableString(value.environment.physicsVersion, 'pack.environment.physicsVersion')
  if (value.environment.colliderSha256 !== null) assertSha256(value.environment.colliderSha256, 'pack.environment.colliderSha256')

  validateCheckpointEvidence(value.subject, 'pack.subject')
  validateCheckpointEvidence(value.opponent, 'pack.opponent')

  assertPlainObject(value.lineage, 'pack.lineage')
  assertExactKeys(value.lineage, ['approvedExampleCount', 'approvedExampleSha256', 'doctrineName', 'parentCheckpointId'], 'pack.lineage')
  if (!Number.isSafeInteger(value.lineage.approvedExampleCount) || (value.lineage.approvedExampleCount as number) < 0) {
    fail('pack.lineage.approvedExampleCount must be a nonnegative integer')
  }
  if (!Array.isArray(value.lineage.approvedExampleSha256) || value.lineage.approvedExampleSha256.some(item => typeof item !== 'string' || !SHA256_HEX.test(item))) {
    fail('pack.lineage.approvedExampleSha256 must contain SHA-256 hex digests')
  }
  if ((value.lineage.approvedExampleSha256 as string[]).length !== value.lineage.approvedExampleCount) {
    fail('pack.lineage.approvedExampleCount must match approvedExampleSha256 length')
  }
  assertNullableString(value.lineage.doctrineName, 'pack.lineage.doctrineName')
  assertNullableString(value.lineage.parentCheckpointId, 'pack.lineage.parentCheckpointId')

  assertPlainObject(value.certification, 'pack.certification')
  assertExactKeys(value.certification, ['kind', 'recordings', 'result', 'rulesVersion', 'scenarioId', 'scenarioSplit', 'seed'], 'pack.certification')
  if (value.certification.kind !== 'public-certification-match.v1') fail('pack.certification.kind invalid')
  if (!Number.isSafeInteger(value.certification.seed) || (value.certification.seed as number) < 0) fail('pack.certification.seed invalid')
  assertString(value.certification.scenarioId, 'pack.certification.scenarioId')
  if (isEvaluationScenario(value.certification.scenarioId as string)) fail('pack.certification.scenarioId must not be hidden/evaluation')
  if (value.certification.scenarioSplit !== 'practice') fail('pack.certification.scenarioSplit must be practice')
  assertString(value.certification.rulesVersion, 'pack.certification.rulesVersion')

  assertPlainObject(value.certification.result, 'pack.certification.result')
  assertExactKeys(value.certification.result, ['banked', 'margin', 'winner'], 'pack.certification.result')
  if (value.certification.result.winner !== null && value.certification.result.winner !== 'subject' && value.certification.result.winner !== 'opponent') {
    fail('pack.certification.result.winner invalid')
  }
  assertPlainObject(value.certification.result.banked, 'pack.certification.result.banked')
  assertExactKeys(value.certification.result.banked, ['opponent', 'subject'], 'pack.certification.result.banked')
  assertFiniteNumber(value.certification.result.banked.subject, 'pack.certification.result.banked.subject')
  assertFiniteNumber(value.certification.result.banked.opponent, 'pack.certification.result.banked.opponent')
  assertFiniteNumber(value.certification.result.margin, 'pack.certification.result.margin')

  if (!Array.isArray(value.certification.recordings) || value.certification.recordings.length !== 2) {
    fail('pack.certification.recordings must contain exactly two recordings')
  }
  validateRecordingEvidence(value.certification.recordings[0], 'pack.certification.recordings[0]')
  validateRecordingEvidence(value.certification.recordings[1], 'pack.certification.recordings[1]')
  const [first, second] = value.certification.recordings as [ProofRecordingEvidence, ProofRecordingEvidence]
  if (first.side !== 0 || first.champion !== 'subject') fail('first recording must be side 0 with subject as champion')
  if (second.side !== 1 || second.champion !== 'opponent') fail('second recording must be side 1 with opponent as champion')

  assertPlainObject(value.disclosure, 'pack.disclosure')
  assertExactKeys(value.disclosure, ['attestationBoundary', 'excluded', 'public'], 'pack.disclosure')
  if (value.disclosure.public !== true) fail('pack.disclosure.public must be true')
  if (!Array.isArray(value.disclosure.attestationBoundary) || value.disclosure.attestationBoundary.some(item => typeof item !== 'string' || item.length === 0)) {
    fail('pack.disclosure.attestationBoundary must contain non-empty strings')
  }
  if (!Array.isArray(value.disclosure.excluded) || value.disclosure.excluded.some(item => typeof item !== 'string' || item.length === 0)) {
    fail('pack.disclosure.excluded must contain non-empty strings')
  }
}
