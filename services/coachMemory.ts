/**
 * Supermemory coach memory (Build Break partner integration). Server-side
 * only — the app saves compact facts when a brain finishes training and
 * recalls them when the Coach panel opens, so a returning player sees what
 * their coach already learned on this device. Namespace-scoped per guest key;
 * signed-in cross-device memory is a later refinement.
 *
 * Unconfigured (no SUPERMEMORY_API_KEY) → `unconfigured`; callers degrade to
 * no memory UI. Nothing here touches the sim, training, or scored matches.
 *
 * API: Supermemory v5 — unversioned routes, one namespace per player.
 * https://supermemory.ai/docs
 */

const SUPERMEMORY_API = 'https://api.supermemory.ai'
const MAX_CONTENT_CHARS = 2_000
const DEFAULT_LIMIT = 5

export function supermemoryKey(env: Record<string, string | undefined>): string | null {
  const key = env.SUPERMEMORY_API_KEY?.trim()
  return key && key.length > 0 ? key : null
}

const NAMESPACE_SAFE = /[^a-zA-Z0-9_:-]/g

/** One Supermemory namespace per player scope, prefixed to keep tenants tidy. */
export function memoryNamespace(scope: string): string | null {
  const cleaned = scope.replace(NAMESPACE_SAFE, '').slice(0, 80)
  if (cleaned.length === 0) return null
  const ns = `clawdy-${cleaned}`
  return /^[a-zA-Z0-9_:-]+$/.test(ns) ? ns : null
}

export type MemoryResult =
  | { kind: 'ok'; memories: string[] }
  | { kind: 'unconfigured' }
  | { kind: 'upstream' }

function authHeaders(apiKey: string): Record<string, string> {
  return { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }
}

async function supermemoryPost(apiKey: string, path: string, body: unknown, timeoutMs = 12_000): Promise<unknown | null> {
  try {
    const response = await fetch(`${SUPERMEMORY_API}${path}`, {
      method: 'POST',
      headers: authHeaders(apiKey),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!response.ok) return null
    return await response.json().catch(() => ({}))
  } catch {
    return null
  }
}

/** Pull displayable fact strings out of a search response, tolerating shape drift. */
export function parseMemoryResults(payload: unknown, limit: number): string[] {
  if (typeof payload !== 'object' || payload === null) return []
  const results = (payload as { results?: unknown }).results
  if (!Array.isArray(results)) return []
  const facts: string[] = []
  for (const item of results) {
    if (facts.length >= limit) break
    if (typeof item !== 'object' || item === null) continue
    const record = item as Record<string, unknown>
    const candidates = [record.memory, record.content, record.text, record.fact, record.chunk]
    for (const candidate of candidates) {
      if (typeof candidate === 'string' && candidate.trim().length > 0) {
        facts.push(candidate.trim().slice(0, 280))
        break
      }
    }
  }
  return facts
}

/** Save one coaching fact. `id` dedupes retries of the same training run. */
export async function rememberCoachFact(
  env: Record<string, string | undefined>,
  scope: string,
  content: string,
  id?: string,
): Promise<{ kind: 'ok' } | { kind: 'unconfigured' } | { kind: 'upstream' }> {
  const apiKey = supermemoryKey(env)
  const namespace = memoryNamespace(scope)
  const text = content.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, MAX_CONTENT_CHARS)
  if (!apiKey) return { kind: 'unconfigured' }
  if (!namespace || text.length === 0) return { kind: 'upstream' }
  const payload = await supermemoryPost(apiKey, `/ns/${namespace}/document`, {
    content: text,
    ...(id ? { id: id.slice(0, 128) } : {}),
    metadata: { kind: 'coach-training' },
  })
  return payload === null ? { kind: 'upstream' } : { kind: 'ok' }
}

/** Recall the most relevant stored coaching facts for this player. */
export async function recallCoachMemories(
  env: Record<string, string | undefined>,
  scope: string,
  query: string,
  limit = DEFAULT_LIMIT,
): Promise<MemoryResult> {
  const apiKey = supermemoryKey(env)
  const namespace = memoryNamespace(scope)
  if (!apiKey) return { kind: 'unconfigured' }
  if (!namespace) return { kind: 'upstream' }
  // hybrid returns stored passages immediately; "memories" only surfaces
  // extracted memories, which lag or never fire for short one-off facts.
  const payload = await supermemoryPost(apiKey, `/ns/${namespace}/search`, {
    query: query.slice(0, 500),
    searchMode: 'hybrid',
    limit,
  })
  if (payload === null) return { kind: 'upstream' }
  return { kind: 'ok', memories: parseMemoryResults(payload, limit) }
}
