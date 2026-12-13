/**
 * Canonical proof packs are repetitive replay JSON. The public Walrus artifact
 * is therefore the gzip-compressed canonical JSON byte stream. The digest
 * anchored on Sui is always over the exact stored artifact bytes; verification
 * decompresses locally after checking that digest. Raw canonical JSON is still
 * accepted when reading so early uncompressed test artifacts remain verifiable.
 */
export const PROOF_ARTIFACT_ENCODING = 'gzip+json-v1'
export const RAW_PROOF_ARTIFACT_ENCODING = 'json'
export const MAX_PROOF_ARTIFACT_BYTES = 2_000_000
export const MAX_PROOF_JSON_BYTES = 12_000_000

function isGzip(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b
}

async function readLimited(stream: ReadableStream<Uint8Array>, limit: number, label: string): Promise<Uint8Array> {
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > limit) throw new Error(`${label} exceeds ${limit} bytes`)
    chunks.push(value)
  }
  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.byteLength
  }
  return out
}

async function transform(bytes: Uint8Array, transformer: TransformStream<Uint8Array, Uint8Array>, limit: number, label: string): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(transformer)
  return readLimited(stream, limit, label)
}

/** Encode canonical proof JSON for publication. Compression is not part of the logical pack schema; the stored bytes are the artifact. */
export async function encodeProofArtifact(canonicalJson: string): Promise<Uint8Array> {
  const jsonBytes = new TextEncoder().encode(canonicalJson)
  if (jsonBytes.byteLength > MAX_PROOF_JSON_BYTES) throw new Error(`proof JSON exceeds ${MAX_PROOF_JSON_BYTES} bytes`)
  const artifact = await transform(jsonBytes, new CompressionStream('gzip') as unknown as TransformStream<Uint8Array, Uint8Array>, MAX_PROOF_ARTIFACT_BYTES, 'compressed proof artifact')
  if (artifact.byteLength === 0) throw new Error('compressed proof artifact is empty')
  return artifact
}

export interface DecodedProofArtifact {
  jsonBytes: Uint8Array
  encoding: typeof PROOF_ARTIFACT_ENCODING | typeof RAW_PROOF_ARTIFACT_ENCODING
}

/** Decode a public proof artifact. Raw JSON is a compatibility path for early uncompressed test artifacts, not the publication format. */
export async function decodeProofArtifact(bytes: Uint8Array): Promise<DecodedProofArtifact> {
  if (bytes.byteLength === 0) throw new Error('proof artifact is empty')
  if (!isGzip(bytes)) {
    if (bytes.byteLength > MAX_PROOF_JSON_BYTES) throw new Error(`proof JSON exceeds ${MAX_PROOF_JSON_BYTES} bytes`)
    return { jsonBytes: bytes, encoding: RAW_PROOF_ARTIFACT_ENCODING }
  }
  if (bytes.byteLength > MAX_PROOF_ARTIFACT_BYTES) throw new Error(`compressed proof artifact exceeds ${MAX_PROOF_ARTIFACT_BYTES} bytes`)
  try {
    return {
      jsonBytes: await transform(bytes, new DecompressionStream('gzip') as unknown as TransformStream<Uint8Array, Uint8Array>, MAX_PROOF_JSON_BYTES, 'decompressed proof JSON'),
      encoding: PROOF_ARTIFACT_ENCODING,
    }
  } catch (error) {
    throw new Error(`invalid compressed proof artifact (${error instanceof Error ? error.message : String(error)})`)
  }
}

export async function parseProofArtifact(bytes: Uint8Array): Promise<{ parsed: unknown; encoding: DecodedProofArtifact['encoding']; jsonBytes: Uint8Array }> {
  const decoded = await decodeProofArtifact(bytes)
  try {
    return { parsed: JSON.parse(new TextDecoder().decode(decoded.jsonBytes)), ...decoded }
  } catch (error) {
    throw new Error(`invalid proof JSON (${error instanceof Error ? error.message : String(error)})`)
  }
}
