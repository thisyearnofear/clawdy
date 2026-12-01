/**
 * The daily shared Prove board — one date, one ritual, no sim change.
 *
 * Prove already runs on a single held-out layout (`sandstone-compete-01`),
 * so every Prove on the same day is already comparable across players. This
 * module adds the shared ritual around that fact: a UTC date key everyone
 * sees together, a season-day count, and a local best-today + streak store.
 *
 * No layout, rival, or scoring changes live here — the board is the same
 * ground for everyone; the day is what is shared. Storage is a single
 * localStorage JSON map (date key → best banked) so a return visit can show
 * "Season day N · best today X · N-day streak" without a backend.
 */

export const DAILY_PROVE_STORAGE_KEY = 'clawdy_daily_prove_v1'
/** First season day — the date the Clash-first identity stack merged. */
export const DAILY_PROVE_SEASON_START = '2026-10-07'

export interface DailyProve {
  /** UTC `YYYY-MM-DD` — the thing everyone shares. */
  dateKey: string
  /** 1-based count of days since the season start. */
  seasonDay: number
}

export function dateKeyFor(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function daysBetweenKeys(fromKey: string, toKey: string): number {
  const from = Date.parse(`${fromKey}T00:00:00Z`)
  const to = Date.parse(`${toKey}T00:00:00Z`)
  if (!Number.isFinite(from) || !Number.isFinite(to)) return NaN
  return Math.round((to - from) / 86_400_000)
}

export function dailyProveForDate(now: Date = new Date()): DailyProve {
  const dateKey = dateKeyFor(now)
  const seasonDay = daysBetweenKeys(DAILY_PROVE_SEASON_START, dateKey) + 1
  return { dateKey, seasonDay: Number.isFinite(seasonDay) && seasonDay > 0 ? seasonDay : 1 }
}

export type DailyProveStore = Record<string, number>

/** Read the local best-per-day map; corrupt entries resolve to empty. */
export function loadDailyProveStore(): DailyProveStore {
  try {
    if (typeof window === 'undefined') return {}
    const raw = window.localStorage.getItem(DAILY_PROVE_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {}
    const store: DailyProveStore = {}
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key) && typeof value === 'number' && Number.isFinite(value) && value >= 0) {
        store[key] = value
      }
    }
    return store
  } catch {
    return {}
  }
}

/**
 * Count consecutive completed days ending at `anchorKey` (inclusive when the
 * anchor itself has an entry). Pure over the key set so the streak contract
 * is unit-testable without touching storage.
 */
export function computeStreak(completedKeys: Iterable<string>, anchorKey: string): number {
  const done = new Set(completedKeys)
  let streak = 0
  let cursor = anchorKey
  while (done.has(cursor)) {
    streak += 1
    const prev = Date.parse(`${cursor}T00:00:00Z`) - 86_400_000
    if (!Number.isFinite(prev)) break
    cursor = new Date(prev).toISOString().slice(0, 10)
  }
  return streak
}

/** Consecutive-day streak ending today (or yesterday, when today is unplayed). */
export function currentStreak(store: DailyProveStore, todayKey: string): number {
  const playedToday = computeStreak(Object.keys(store), todayKey)
  if (playedToday > 0) return playedToday
  const prev = Date.parse(`${todayKey}T00:00:00Z`) - 86_400_000
  if (!Number.isFinite(prev)) return 0
  return computeStreak(Object.keys(store), new Date(prev).toISOString().slice(0, 10))
}

export interface DailyProveRecord {
  best: number
  isNewBest: boolean
  streak: number
}

/**
 * Record a finished Prove run. Keeps the max banked per date key; a lower
 * re-run never regresses the day's best. Returns the day's best, whether
 * this run set it, and the streak ending today.
 */
export function recordDailyProveResult(
  store: DailyProveStore,
  dateKey: string,
  banked: number,
): DailyProveRecord {
  const previous = store[dateKey] ?? null
  const best = previous === null ? banked : Math.max(previous, banked)
  const next = { ...store, [dateKey]: best }
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(DAILY_PROVE_STORAGE_KEY, JSON.stringify(next))
    }
  } catch {
    // Private mode: the day's best just doesn't persist.
  }
  return { best, isNewBest: previous === null || banked > previous, streak: currentStreak(next, dateKey) }
}
