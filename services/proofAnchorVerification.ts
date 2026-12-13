import type { SuiGrpcClient } from '@mysten/sui/grpc'

export interface ProofAnchorChainExpectation {
  packageId: string | null
  proofObjectId: string
  artifactSha256: string
  checkpointSha256: string
  walrusBlobId: string
  schemaVersion: string
  transactionDigest?: string | null
}

export interface ProofAnchorChainVerification {
  passed: boolean
  detail: string
  objectType: string | null
  publisher: string | null
  previousTransaction: string | null
  immutable: boolean
}

function hex(buffer: Uint8Array): string {
  return [...buffer].map(byte => byte.toString(16).padStart(2, '0')).join('')
}

function decodeBase64(value: string): Uint8Array | null {
  try {
    if (typeof atob === 'function') return Uint8Array.from(atob(value), char => char.charCodeAt(0))
    if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(value, 'base64'))
  } catch {
    return null
  }
  return null
}

/** Sui JSON represents vector<u8> differently across transports; accept the common shapes rather than trusting one API. */
export function moveBytesToHex(value: unknown): string | null {
  if (Array.isArray(value) && value.every(byte => Number.isInteger(byte) && byte >= 0 && byte <= 255)) {
    return hex(new Uint8Array(value))
  }
  if (typeof value === 'string') {
    const bare = value.startsWith('0x') ? value.slice(2) : value
    if (/^[0-9a-fA-F]+$/.test(bare) && bare.length % 2 === 0) return bare.toLowerCase()
    const decoded = decodeBase64(value)
    return decoded ? hex(decoded) : null
  }
  return null
}

function moveString(value: unknown): string | null {
  if (typeof value === 'string') return value
  if (typeof value === 'object' && value !== null && 'bytes' in value) {
    const bytes = moveBytesToHex((value as { bytes?: unknown }).bytes)
    if (!bytes) return null
    try {
      return new TextDecoder().decode(new Uint8Array(bytes.match(/../g)?.map(byte => Number.parseInt(byte, 16)) ?? []))
    } catch {
      return null
    }
  }
  return null
}

function objectFields(json: unknown): Record<string, unknown> | null {
  if (typeof json !== 'object' || json === null) return null
  const value = json as Record<string, unknown>
  const nested = value.fields ?? value.value ?? value
  if (typeof nested !== 'object' || nested === null) return null
  const nestedRecord = nested as Record<string, unknown>
  return typeof nestedRecord.fields === 'object' && nestedRecord.fields !== null
    ? nestedRecord.fields as Record<string, unknown>
    : nestedRecord
}

function ownerIsImmutable(owner: unknown): boolean {
  if (owner === 'Immutable') return true
  if (typeof owner !== 'object' || owner === null) return false
  const value = owner as Record<string, unknown>
  return value.$kind === 'Immutable' || value.Immutable === true
}

function digestString(value: unknown): string | null {
  if (typeof value === 'string') return value
  if (typeof value === 'object' && value !== null) {
    const record = value as Record<string, unknown>
    return typeof record.digest === 'string' ? record.digest : typeof record.transaction === 'string' ? record.transaction : null
  }
  return null
}

/**
 * Reads the immutable proof object from Sui and compares the public evidence
 * fields byte-for-byte. This is a verification adapter, not a trusted status
 * copy: the caller has already recomputed the Walrus artifact digest locally.
 */
export async function verifyProofAnchorOnChain(client: SuiGrpcClient, expected: ProofAnchorChainExpectation): Promise<ProofAnchorChainVerification> {
  const response = await client.getObject({
    objectId: expected.proofObjectId,
    include: { json: true, previousTransaction: true },
  })
  const object = response.object as unknown as Record<string, unknown> | null
  if (!object) return { passed: false, detail: 'proof object not found', objectType: null, publisher: null, previousTransaction: null, immutable: false }

  const objectType = typeof object.type === 'string' ? object.type : null
  const json = objectFields(object.json)
  if (!json) return { passed: false, detail: 'proof object JSON content unavailable', objectType, publisher: null, previousTransaction: null, immutable: ownerIsImmutable(object.owner) }

  const artifact = moveBytesToHex(json.artifact_sha256)
  const checkpoint = moveBytesToHex(json.checkpoint_sha256)
  const blob = moveString(json.walrus_blob_id)
  const schema = moveString(json.schema_version)
  const publisher = moveString(json.publisher)
  const previousTransaction = digestString(object.previousTransaction)
  const immutable = ownerIsImmutable(object.owner)
  const problems: string[] = []

  if (!objectType?.includes('::proof_registry::AgentProof')) problems.push('unexpected object type')
  if (expected.packageId && objectType && !objectType.startsWith(`${expected.packageId}::`)) problems.push('package mismatch')
  if (artifact !== expected.artifactSha256) problems.push('artifact digest mismatch')
  if (checkpoint !== expected.checkpointSha256) problems.push('checkpoint digest mismatch')
  if (blob !== expected.walrusBlobId) problems.push('Walrus blob id mismatch')
  if (schema !== expected.schemaVersion) problems.push('schema mismatch')
  if (!immutable) problems.push('proof object is not immutable')
  if (expected.transactionDigest && previousTransaction && previousTransaction !== expected.transactionDigest) problems.push('transaction digest mismatch')

  return {
    passed: problems.length === 0,
    detail: problems.length === 0 ? 'Sui object matches the recomputed proof artifact and Walrus blob' : problems.join('; '),
    objectType,
    publisher,
    previousTransaction,
    immutable,
  }
}
