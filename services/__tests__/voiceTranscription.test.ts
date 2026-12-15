import { describe, expect, it, vi, afterEach } from 'vitest'
import { MAX_VOICE_NOTE_BYTES, assemblyAiKey, transcribeVoiceNote } from '../voiceTranscription'

const KEY = { ASSEMBLYAI_API_KEY: 'test-key' }
const AUDIO = new ArrayBuffer(128)

function jsonResponse(body: unknown, ok = true, status = 200) {
  return new Response(JSON.stringify(body), { status: ok ? status : status, headers: { 'Content-Type': 'application/json' } })
}

afterEach(() => vi.unstubAllGlobals())

describe('assemblyAiKey', () => {
  it('returns the trimmed key or null', () => {
    expect(assemblyAiKey({ ASSEMBLYAI_API_KEY: '  abc  ' })).toBe('abc')
    expect(assemblyAiKey({ ASSEMBLYAI_API_KEY: '' })).toBeNull()
    expect(assemblyAiKey({})).toBeNull()
  })
})

describe('transcribeVoiceNote', () => {
  it('is unconfigured without a key and never calls the network', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    expect(await transcribeVoiceNote({}, AUDIO)).toEqual({ kind: 'unconfigured' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('rejects empty and oversized audio before any network call', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    expect(await transcribeVoiceNote(KEY, new ArrayBuffer(0))).toEqual({ kind: 'upstream' })
    expect(await transcribeVoiceNote(KEY, new ArrayBuffer(MAX_VOICE_NOTE_BYTES + 1))).toEqual({ kind: 'upstream' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('runs upload → transcript → poll and returns the text', async () => {
    const calls: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      calls.push(url)
      if (url.endsWith('/upload')) return jsonResponse({ upload_url: 'https://cdn.example/audio.webm' })
      if (url.endsWith('/transcript') && !url.includes('/transcript/')) {
        return jsonResponse({ id: 'tr-1', status: 'queued' })
      }
      if (url.endsWith('/transcript/tr-1')) return jsonResponse({ id: 'tr-1', status: 'completed', text: 'take the ridge when it floods' })
      return jsonResponse({}, false, 404)
    }))
    const result = await transcribeVoiceNote(KEY, AUDIO)
    expect(result).toEqual({ kind: 'ok', text: 'take the ridge when it floods' })
    expect(calls[0]).toContain('/upload')
    expect(calls[1]).toContain('/transcript')
    expect(calls[2]).toContain('/transcript/tr-1')
  })

  it('keeps polling through queued statuses', async () => {
    let polls = 0
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/upload')) return jsonResponse({ upload_url: 'https://cdn.example/a.webm' })
      if (url.endsWith('/transcript')) return jsonResponse({ id: 'tr-2' })
      polls += 1
      return jsonResponse({ status: polls < 2 ? 'processing' : 'completed', text: 'bank sooner' })
    }))
    const result = await transcribeVoiceNote(KEY, AUDIO)
    expect(result).toEqual({ kind: 'ok', text: 'bank sooner' })
    expect(polls).toBe(2)
  })

  it('returns empty when the transcript completes with no speech', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/upload')) return jsonResponse({ upload_url: 'https://cdn.example/a.webm' })
      if (url.endsWith('/transcript')) return jsonResponse({ id: 'tr-3' })
      return jsonResponse({ status: 'completed', text: '   ' })
    }))
    expect(await transcribeVoiceNote(KEY, AUDIO)).toEqual({ kind: 'empty' })
  })

  it('surfaces upstream failure when upload fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, false, 401)))
    expect(await transcribeVoiceNote(KEY, AUDIO)).toEqual({ kind: 'upstream' })
  })

  it('surfaces upstream failure when the transcript job errors', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/upload')) return jsonResponse({ upload_url: 'https://cdn.example/a.webm' })
      if (url.endsWith('/transcript')) return jsonResponse({ id: 'tr-4' })
      return jsonResponse({ status: 'error' })
    }))
    expect(await transcribeVoiceNote(KEY, AUDIO)).toEqual({ kind: 'upstream' })
  })
})
