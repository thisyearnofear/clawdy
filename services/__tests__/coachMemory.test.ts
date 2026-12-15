import { describe, expect, it } from 'vitest'
import { memoryNamespace, parseMemoryResults, supermemoryKey } from '../coachMemory'

describe('supermemoryKey', () => {
  it('returns the trimmed key or null', () => {
    expect(supermemoryKey({ SUPERMEMORY_API_KEY: '  sm_abc  ' })).toBe('sm_abc')
    expect(supermemoryKey({ SUPERMEMORY_API_KEY: '' })).toBeNull()
    expect(supermemoryKey({})).toBeNull()
  })
})

describe('memoryNamespace', () => {
  it('prefixes and sanitizes the scope into a valid namespace', () => {
    expect(memoryNamespace('guest-1234-abcd')).toBe('clawdy-guest-1234-abcd')
    expect(memoryNamespace('user_42')).toBe('clawdy-user_42')
  })

  it('strips characters outside the namespace alphabet', () => {
    expect(memoryNamespace('guest abc/def?x=1')).toBe('clawdy-guestabcdefx1')
  })

  it('rejects scopes that sanitize to nothing', () => {
    expect(memoryNamespace('')).toBeNull()
    expect(memoryNamespace('///')).toBeNull()
  })
})

describe('parseMemoryResults', () => {
  it('extracts fact strings from common result shapes', () => {
    const payload = {
      results: [
        { memory: 'Trained brain "Ash" on flood timing.' },
        { content: 'Prefers the ridge road.' },
        { unrelated: true },
        { text: 'Banks early before floods.' },
        { chunk: 'Hybrid search returns stored passages in chunk.' },
      ],
    }
    expect(parseMemoryResults(payload, 5)).toEqual([
      'Trained brain "Ash" on flood timing.',
      'Prefers the ridge road.',
      'Banks early before floods.',
      'Hybrid search returns stored passages in chunk.',
    ])
  })

  it('respects the limit and tolerates non-array payloads', () => {
    const payload = { results: [{ memory: 'a' }, { memory: 'b' }, { memory: 'c' }] }
    expect(parseMemoryResults(payload, 2)).toEqual(['a', 'b'])
    expect(parseMemoryResults({}, 5)).toEqual([])
    expect(parseMemoryResults(null, 5)).toEqual([])
    expect(parseMemoryResults({ results: 'nope' }, 5)).toEqual([])
  })
})
