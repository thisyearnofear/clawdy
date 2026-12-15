import { NextResponse } from 'next/server'
import { MAX_VOICE_NOTE_BYTES, assemblyAiKey, transcribeVoiceNote } from '../../../services/voiceTranscription'

/**
 * Coach voice notes (Build Break / AssemblyAI): the browser records a short
 * clip and POSTs the raw audio here; the route transcribes it server-side and
 * returns plain text that lands in the coach's note field for review. The
 * transcript is only ever treated as coaching text — it goes through the same
 * coach-intent path as typed notes and cannot touch scored matches.
 *
 * GET probes configuration so the UI can hide the mic when no key is set.
 * Unconfigured → 503; transcription failure → 502. Both degrade honestly:
 * the coach can always type instead.
 */
export const runtime = 'nodejs'

const AUDIO_CONTENT = /^audio\/|^application\/octet-stream/

export async function GET() {
  return NextResponse.json({ configured: assemblyAiKey(process.env) !== null })
}

export async function POST(request: Request) {
  const contentType = request.headers.get('content-type') ?? ''
  if (!AUDIO_CONTENT.test(contentType)) {
    return NextResponse.json({ error: 'audio-body-required' }, { status: 415 })
  }
  const audio = await request.arrayBuffer()
  if (audio.byteLength === 0) {
    return NextResponse.json({ error: 'empty-audio' }, { status: 400 })
  }
  if (audio.byteLength > MAX_VOICE_NOTE_BYTES) {
    return NextResponse.json({ error: 'audio-too-large' }, { status: 413 })
  }
  const result = await transcribeVoiceNote(process.env, audio)
  if (result.kind === 'unconfigured') {
    return NextResponse.json({ error: 'voice-not-configured' }, { status: 503 })
  }
  if (result.kind === 'empty') {
    return NextResponse.json({ error: 'no-speech-detected' }, { status: 422 })
  }
  if (result.kind === 'upstream') {
    return NextResponse.json({ error: 'transcription-upstream-error' }, { status: 502 })
  }
  return NextResponse.json({ text: result.text })
}
