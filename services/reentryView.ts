/**
 * What a returning player should be met with.
 *
 * Return visits are measured (`session.return` on a 20h+ gap) but were never
 * answered — the visit counted, then the player landed on the same cold
 * sidebar as a stranger. The companion-retention finding says the gap itself
 * is the mechanic: someone who left a trained brain behind should be greeted
 * by it, not by a blank field.
 *
 * Pure, like `coachPanelView`, so the greeting contract is unit-testable
 * rather than discovered by reading JSX.
 */

export interface ReentryInput {
  /** Null unless this boot qualifies as a return (see `returnVisitGapHours`). */
  gapHours: number | null
  /** Only players who finished a run get a greeting — a bounce never counts. */
  hasCompletedRun: boolean
  /** A trained brain waiting is the reason to lead with Prove. */
  hasOwnBrain: boolean
  /** Once Prove has been tried, the handoff has done its job. */
  hasProved: boolean
}

export interface ReentryView {
  /** "20 hours later" / "a day later" / "3 days later". */
  gapLabel: string
  /** Trained and never proven: lead with the held-out Match, not another Clash. */
  proveFirst: boolean
}

export function formatReturnGap(gapHours: number): string {
  if (gapHours < 24) return `${gapHours} hour${gapHours === 1 ? '' : 's'} later`
  if (gapHours < 48) return 'a day later'
  return `${Math.round(gapHours / 24)} days later`
}

export function reentryView(input: ReentryInput): ReentryView | null {
  if (!input.hasCompletedRun || input.gapHours === null) return null
  return {
    gapLabel: formatReturnGap(input.gapHours),
    proveFirst: input.hasOwnBrain && !input.hasProved,
  }
}
