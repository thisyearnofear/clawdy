import { describe, expect, it } from 'vitest'
import { decodeProofArtifact, encodeProofArtifact, parseProofArtifact, PROOF_ARTIFACT_ENCODING, RAW_PROOF_ARTIFACT_ENCODING } from '../proofArtifact'
import { sha256Hex } from '../agentProof'

describe('proof artifact codec', () => {
  it('compresses and restores canonical JSON byte-for-byte', async () => {
    const canonical = JSON.stringify({ z: ' repetitive repetitive repetitive', a: [1, 2, 3] })
    const artifact = await encodeProofArtifact(canonical)
    expect(artifact[0]).toBe(0x1f)
    expect(artifact[1]).toBe(0x8b)
    const decoded = await decodeProofArtifact(artifact)
    expect(decoded.encoding).toBe(PROOF_ARTIFACT_ENCODING)
    expect(new TextDecoder().decode(decoded.jsonBytes)).toBe(canonical)
  })

  it('accepts raw JSON as a legacy artifact', async () => {
    const bytes = new TextEncoder().encode('{"schemaVersion":"legacy"}')
    const parsed = await parseProofArtifact(bytes)
    expect(parsed.encoding).toBe(RAW_PROOF_ARTIFACT_ENCODING)
    expect(parsed.parsed).toEqual({ schemaVersion: 'legacy' })
  })

  it('rejects truncated gzip payloads rather than silently accepting them', async () => {
    const artifact = await encodeProofArtifact('{"a":"abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyz"}')
    await expect(parseProofArtifact(artifact.slice(0, Math.max(2, artifact.length - 4)))).rejects.toThrow('invalid compressed proof artifact')
  })

  it('hashes the exact compressed artifact bytes independently of the logical JSON digest', async () => {
    const canonical = '{"a":1}'
    const artifact = await encodeProofArtifact(canonical)
    expect(await sha256Hex(artifact)).not.toBe(await sha256Hex(new TextEncoder().encode(canonical)))
  })
})
