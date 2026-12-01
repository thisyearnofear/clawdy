import { describe, expect, it } from 'vitest'
import { formatReturnGap, reentryView } from '../reentryView'

describe('reentryView', () => {
  it('stays silent for first visits, bounces, and same-day reloads', () => {
    expect(reentryView({ gapHours: null, hasCompletedRun: true, hasOwnBrain: true, hasProved: false })).toBeNull()
    expect(reentryView({ gapHours: 30, hasCompletedRun: false, hasOwnBrain: false, hasProved: false })).toBeNull()
  })

  it('leads with Prove while a trained brain waits unproven', () => {
    const view = reentryView({ gapHours: 26, hasCompletedRun: true, hasOwnBrain: true, hasProved: false })
    expect(view).toEqual({ gapLabel: 'a day later', proveFirst: true })
  })

  it('leads with Clash once Prove has been tried or nothing is trained', () => {
    expect(reentryView({ gapHours: 21, hasCompletedRun: true, hasOwnBrain: true, hasProved: true })?.proveFirst).toBe(false)
    expect(reentryView({ gapHours: 72, hasCompletedRun: true, hasOwnBrain: false, hasProved: false }))
      .toEqual({ gapLabel: '3 days later', proveFirst: false })
  })
})

describe('formatReturnGap', () => {
  it('reads like a person, not a timestamp', () => {
    expect(formatReturnGap(20)).toBe('20 hours later')
    expect(formatReturnGap(1)).toBe('1 hour later')
    expect(formatReturnGap(30)).toBe('a day later')
    expect(formatReturnGap(50)).toBe('2 days later')
  })
})
