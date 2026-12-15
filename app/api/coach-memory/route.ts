import { NextResponse } from 'next/server'
import { recallCoachMemories, rememberCoachFact, supermemoryKey } from '../../../services/coachMemory'

/**
 * Coach memory (Build Break / Supermemory): the app saves a compact fact when
 * a brain finishes training and recalls stored facts when the Coach panel
 * opens, scoped to the player's guest key (or account id later). Memory is
 * presentation/context only — it never feeds the sim, training data, or
 * scored matches, and it degrades silently when SUPERMEMORY_API_KEY is unset.
 *
 * GET  /api/coach-memory?scope=<guestKey>&q=<query> → { configured, memories[] }
 * POST /api/coach-memory { scope, content, id? }          → { ok: true }
 */
export const runtime = 'nodejs'

const MAX_SCOPE_CHARS = 128
const MAX_CONTENT_CHARS = 2_000

function cleanScope(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const scope = raw.trim()
  return scope.length > 0 && scope.length <= MAX_SCOPE_CHARS ? scope : null
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const scope = cleanScope(url.searchParams.get('scope'))
  const query = (url.searchParams.get('q') ?? 'coaching lessons doctrine preferences').slice(0, 500)
  if (!scope) {
    return NextResponse.json({ error: 'scope-required' }, { status: 400 })
  }
  if (supermemoryKey(process.env) === null) {
    return NextResponse.json({ configured: false, memories: [] })
  }
  const result = await recallCoachMemories(process.env, scope, query)
  if (result.kind === 'unconfigured') {
    return NextResponse.json({ configured: false, memories: [] })
  }
  if (result.kind === 'upstream') {
    return NextResponse.json({ error: 'memory-upstream-error' }, { status: 502 })
  }
  return NextResponse.json({ configured: true, memories: result.memories })
}

export async function POST(request: Request) {
  let payload: { scope?: unknown; content?: unknown; id?: unknown }
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid-json' }, { status: 400 })
  }
  const scope = cleanScope(payload.scope)
  const content = typeof payload.content === 'string' ? payload.content.trim() : ''
  const id = typeof payload.id === 'string' ? payload.id.trim().slice(0, 128) : undefined
  if (!scope || content.length === 0 || content.length > MAX_CONTENT_CHARS) {
    return NextResponse.json({ error: 'scope-and-content-required' }, { status: 400 })
  }
  const result = await rememberCoachFact(process.env, scope, content, id || undefined)
  if (result.kind === 'unconfigured') {
    return NextResponse.json({ error: 'memory-not-configured' }, { status: 503 })
  }
  if (result.kind === 'upstream') {
    return NextResponse.json({ error: 'memory-upstream-error' }, { status: 502 })
  }
  return NextResponse.json({ ok: true })
}
