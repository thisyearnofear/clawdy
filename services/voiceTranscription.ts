/**
 * AssemblyAI transcription for coach voice notes (Build Break partner
 * integration). Server-side only — the browser records a short voice note and
 * POSTs the audio to /api/coach-transcribe, which uploads it to AssemblyAI,
 * submits a transcript job and polls until it completes. The transcript lands
 * in the coach's note field for review before anything is proposed; nothing
 * here touches the sim, training, or scored matches.
 *
 * Unconfigured (no ASSEMBLYAI_API_KEY) → callers get `unconfigured` and the
 * route answers 503; the client hides the mic affordance via the GET probe.
 */

const ASSEMBLYAI_API = 'https://api.assemblyai.com/v2'

/** ~8 MB covers well over a minute of opus audio; coaching notes are seconds. */
export const MAX_VOICE_NOTE_BYTES = 8 * 1024 * 1024

const UPLOAD_TIMEOUT_MS = 15_000
const CREATE_TIMEOUT_MS = 15_000
const POLL_INTERVAL_MS = 1_200
const POLL_TIMEOUT_MS = 30_000

export function assemblyAiKey(env: Record<string, string | undefined>): string | null {
  const key = env.ASSEMBLYAI_API_KEY?.trim()
  return key && key.length > 0 ? key : null
}

export type TranscriptionResult =
  | { kind: 'ok'; text: string }
  | { kind: 'unconfigured' }
  | { kind: 'empty' }
  | { kind: 'upstream' }

interface AssemblyTranscript {
  status?: string
  text?: string
  error?: string
}

async function assemblyFetch(
  apiKey: string,
  path: string,
  init: RequestInit & { timeoutMs?: number },
): Promise<Response | null> {
  try {
    const { timeoutMs, ...rest } = init
    return await fetch(`${ASSEMBLYAI_API}${path}`, {
      ...rest,
      headers: { Authorization: apiKey, ...(rest.headers ?? {}) },
      signal: AbortSignal.timeout(timeoutMs ?? 15_000),
    })
  } catch {
    return null
  }
}

/** Upload raw audio bytes; AssemblyAI returns a URL the transcript job can read. */
async function uploadAudio(apiKey: string, audio: ArrayBuffer): Promise<string | null> {
  const response = await assemblyFetch(apiKey, '/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: audio,
    timeoutMs: UPLOAD_TIMEOUT_MS,
  })
  if (!response?.ok) return null
  const data = (await response.json().catch(() => null)) as { upload_url?: string } | null
  return typeof data?.upload_url === 'string' ? data.upload_url : null
}

async function createTranscript(apiKey: string, audioUrl: string): Promise<string | null> {
  const response = await assemblyFetch(apiKey, '/transcript', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audio_url: audioUrl, format_text: true }),
    timeoutMs: CREATE_TIMEOUT_MS,
  })
  if (!response?.ok) return null
  const data = (await response.json().catch(() => null)) as { id?: string } | null
  return typeof data?.id === 'string' ? data.id : null
}

async function pollTranscript(apiKey: string, transcriptId: string): Promise<TranscriptionResult> {
  const deadline = Date.now() + POLL_TIMEOUT_MS
  while (Date.now() < deadline) {
    const response = await assemblyFetch(apiKey, `/transcript/${transcriptId}`, { timeoutMs: 10_000 })
    if (!response?.ok) return { kind: 'upstream' }
    const data = (await response.json().catch(() => null)) as AssemblyTranscript | null
    if (!data) return { kind: 'upstream' }
    if (data.status === 'completed') {
      const text = typeof data.text === 'string' ? data.text.trim() : ''
      return text.length > 0 ? { kind: 'ok', text } : { kind: 'empty' }
    }
    if (data.status === 'error') return { kind: 'upstream' }
    await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL_MS))
  }
  return { kind: 'upstream' }
}

/**
 * Transcribe one voice note. Kept thin and sequential — upload → submit →
 * poll — because AssemblyAI's async transcript API is the simplest reliable
 * path for sub-minute notes; streaming STT would add a websocket for no
 * coaching benefit.
 */
export async function transcribeVoiceNote(
  env: Record<string, string | undefined>,
  audio: ArrayBuffer,
): Promise<TranscriptionResult> {
  const apiKey = assemblyAiKey(env)
  if (!apiKey) return { kind: 'unconfigured' }
  if (audio.byteLength === 0 || audio.byteLength > MAX_VOICE_NOTE_BYTES) return { kind: 'upstream' }
  const audioUrl = await uploadAudio(apiKey, audio)
  if (!audioUrl) return { kind: 'upstream' }
  const transcriptId = await createTranscript(apiKey, audioUrl)
  if (!transcriptId) return { kind: 'upstream' }
  return pollTranscript(apiKey, transcriptId)
}
