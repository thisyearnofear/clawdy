import { describe, expect, it } from 'vitest'
import {
  computeStreak,
  currentStreak,
  dailyProveForDate,
  dateKeyFor,
  recordDailyProveResult,
} from '../dailyProve'

describe('dailyProve', () => {
  it('keys by UTC date with a 1-based season day', () => {
    expect(dateKeyFor(new Date('2026-12-02T01:30:00Z'))).toBe('2026-12-02')
    const board = dailyProveForDate(new Date('2026-10-07T12:00:00Z'))
    expect(board).toEqual({ dateKey: '2026-10-07', seasonDay: 1 })
    expect(dailyProveForDate(new Date('2026-10-08T00:00:00Z')).seasonDay).toBe(2)
  })

  it('counts consecutive days back from the anchor', () => {
    expect(computeStreak(['2026-12-01', '2026-12-02'], '2026-12-02')).toBe(2)
    // A gap breaks the streak even with older history present.
    expect(computeStreak(['2026-11-29', '2026-12-01', '2026-12-02'], '2026-12-02')).toBe(2)
    expect(computeStreak(['2026-12-01'], '2026-12-02')).toBe(0)
  })

  it('carries yesterday’s streak until today is played', () => {
    expect(currentStreak({ '2026-12-01': 5 }, '2026-12-02')).toBe(1)
    expect(currentStreak({ '2026-11-30': 5, '2026-12-01': 7 }, '2026-12-02')).toBe(2)
    expect(currentStreak({}, '2026-12-02')).toBe(0)
  })

  it('keeps the max per day and never regresses', () => {
    const first = recordDailyProveResult({}, '2026-12-02', 6)
    expect(first).toEqual({ best: 6, isNewBest: true, streak: 1 })
    const lower = recordDailyProveResult({ '2026-12-02': 6 }, '2026-12-02', 4)
    expect(lower.best).toBe(6)
    expect(lower.isNewBest).toBe(false)
    const higher = recordDailyProveResult({ '2026-12-01': 3, '2026-12-02': 6 }, '2026-12-02', 9)
    expect(higher).toEqual({ best: 9, isNewBest: true, streak: 2 })
  })
})
