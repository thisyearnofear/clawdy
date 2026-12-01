'use client'

import { CalendarCheck } from 'lucide-react'
import styles from '../environment/ArenaScene.module.css'

/**
 * The daily shared Prove board — presentational only. Same held-out ground
 * for everyone today; the day, the best-today, and the streak are the ritual.
 * All date/streak math lives in `services/dailyProve`.
 */
export function DailyProveCard({
  seasonDay,
  dateKey,
  bestToday,
  streak,
  proveSelected,
  disabled,
  onProve,
}: {
  seasonDay: number
  dateKey: string
  bestToday: number | null
  streak: number
  proveSelected: boolean
  disabled: boolean
  onProve: () => void
}) {
  return (
    <section className={styles.ruleCard} aria-label="Daily Prove board">
      <strong>
        <CalendarCheck size={13} aria-hidden /> Daily Prove · season day {seasonDay}
      </strong>
      <p>
        {dateKey} — same held-out ground for everyone today. Same layout, same rival, comparable scores.
        {bestToday !== null ? ` Your best today: ${bestToday} banked.` : ' No attempt yet today.'}
        {streak > 1 ? ` ${streak}-day streak.` : ''}
      </p>
      <button
        type="button"
        className={styles.secondaryButton}
        onClick={onProve}
        disabled={disabled || proveSelected}
        title={proveSelected ? 'Already on today’s Prove board' : 'Switch to the scored Prove match'}
      >
        {proveSelected ? 'On today’s board' : 'Prove today’s board'}
      </button>
    </section>
  )
}
