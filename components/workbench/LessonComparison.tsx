'use client'

import { GitCompareArrows, Play, RotateCcw } from 'lucide-react'
import { describeBehaviourChange, summarizeBehaviourChange } from '../../services/behaviourDelta'
import { deriveComparisonInsights } from '../../services/comparisonInsights'
import type { PracticeComparison } from '../../services/practiceComparison'
import styles from '../environment/ArenaScene.module.css'
import { friendlyActionLabel, routeLabel } from './readouts'

export function LessonComparison({
  comparison,
  reviewing,
  onWatch,
  onJumpToDivergence,
  onRecompare,
  recompareBusy = false,
}: {
  comparison: PracticeComparison
  reviewing: 'baseline' | 'trained' | null
  onWatch: (which: 'baseline' | 'trained') => void
  onJumpToDivergence: () => void
  /**
   * Optional: re-derive the comparison. The two recordings are held in memory
   * only (two 241-frame runs are far too large to persist), so a reload or a
   * reset loses them. Re-deriving is deterministic and the coaching worker is
   * already warm, so this turns a dead end into a couple of seconds.
   */
  onRecompare?: () => void
  recompareBusy?: boolean
}) {
  const delta = comparison.bankedDelta
  const divergence = comparison.firstDivergence
  // The learning itself, not just the score: how many decisions actually moved,
  // and which route swaps account for it.
  const behaviour = summarizeBehaviourChange(comparison.baseline.decisions, comparison.trained.decisions)
  const evidenceFacts = deriveComparisonInsights(comparison).facts
    .filter(fact => fact.changed)
    .slice(0, 4)
  const noVisibleLessonEffect = behaviour.compared > 0 && behaviour.changed === 0 && behaviour.rejectionDelta === 0 && evidenceFacts.length === 0
  const routeSwaps: { tick: number; from: string; to: string }[] = []
  for (const decision of comparison.baseline.decisions) {
    if (!decision.accepted || decision.action.type !== 'move') continue
    const other = comparison.trained.decisions.find(candidate => candidate.tick === decision.tick)
    if (!other?.accepted || other.action.type !== 'move' || other.action.edgeId === decision.action.edgeId) continue
    routeSwaps.push({
      tick: decision.tick,
      from: routeLabel(decision.action.edgeId),
      to: routeLabel(other.action.edgeId),
    })
    if (routeSwaps.length >= 6) break
  }
  return (
    <section className={styles.lessonCard} aria-label="Practice comparison" role="status">
      <div className={styles.trainingResultHeader}>
        <GitCompareArrows size={14} />
        <strong>
          {delta > 0
            ? `Coaching paid off: +${delta} banked`
            : delta < 0
              ? `Not yet: ${delta} — a dip before it clicks`
              : 'Even score — check what moved'}
        </strong>
      </div>
      <p className={styles.correctionNote}>
        These scores are from a <strong>fresh matched re-run</strong> of both brains on this practice board — not the race you just coached or watched.
      </p>
      <p className={styles.behaviourLine}>
        <strong>What your brain changed</strong>
        {describeBehaviourChange(behaviour)}
      </p>
      {noVisibleLessonEffect && (
        <p className={styles.noChangeNote}>
          <strong>Next coaching move</strong>
          Approve one or two more measured lessons — especially moments with a non-zero measured consequence — then train again. One example does not always move the whole policy.
        </p>
      )}
      {evidenceFacts.length > 0 && (
        <div className={styles.comparisonFactsBlock}>
          <strong>Evidence beyond score</strong>
          <div className={styles.comparisonFacts}>
            {evidenceFacts.map(fact => (
              <span
                key={fact.key}
                className={`${styles.comparisonFact} ${fact.direction === 'better' ? styles.factBetter : styles.factWorse}`}
                title={fact.detail}
              >
                <strong>{fact.label}</strong>
                <span>{fact.text}</span>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className={styles.trainingResultGrid}>
        <div>
          <span>Parent</span>
          <strong>{comparison.baseline.banked}</strong>
          <small>{comparison.baseline.checkpointName} · banked on re-run</small>
        </div>
        <div>
          <span>Trained</span>
          <strong>{comparison.trained.banked}</strong>
          <small>{comparison.trained.checkpointName} · banked on re-run</small>
        </div>
        <div>
          <span>Score change</span>
          <strong className={delta > 0 ? styles.improvementPositive : ''}>
            {delta >= 0 ? '+' : ''}{delta}
          </strong>
          <small>delta on the fresh re-run</small>
        </div>
      </div>
      <p className={styles.correctionNote}>
        Matched physical practice (not held-out or ranked). On this re-run, rival banked {comparison.baseline.rivalBanked} against Parent and {comparison.trained.rivalBanked} against Trained; trained-run winner: {comparison.trained.winner ?? 'draw'}.
      </p>
      {delta < 0 && (
        <p className={styles.correctionNote}>
          <strong>A dip here is normal</strong> — one correction can regress before it clicks. Approve a few more examples, or try a different fix, before judging this brain.
        </p>
      )}
      {divergence ? (
        <p className={styles.correctionNote}>
          First different accepted decision at {(divergence.tick / 20).toFixed(1)}s: parent chose <em>{friendlyActionLabel(divergence.parentAction)}</em>, trained chose <em>{friendlyActionLabel(divergence.childAction)}</em>.
          <button type="button" className={styles.actionButtonSmall} onClick={onJumpToDivergence}>
            Jump to first different decision
          </button>
        </p>
      ) : (
        <p className={styles.correctionNote}>No different accepted decisions on this fresh re-run.</p>
      )}
      {routeSwaps.length > 0 && (
        <details className={styles.referenceDetails}>
          <summary>Route changes ({routeSwaps.length}{comparison.baseline.decisions.length > routeSwaps.length ? '+' : ''})</summary>
          <ul className={styles.routeSwapList}>
            {routeSwaps.map(swap => (
              <li key={swap.tick}>
                <span className={styles.routeSwapTick}>t{swap.tick}</span>
                <span className={styles.routeSwapFrom}>{swap.from}</span>
                <span aria-hidden="true">→</span>
                <span className={styles.routeSwapTo}>{swap.to}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <div className={styles.replayButtons}>
        <button type="button" className={styles.frameCoachButton} onClick={() => onWatch('trained')} aria-pressed={reviewing === 'trained'}>
          <Play size={13} /> {noVisibleLessonEffect ? 'Watch trained re-run' : 'See what changed'}
        </button>
        <button type="button" className={styles.frameCoachButton} onClick={() => onWatch('baseline')} aria-pressed={reviewing === 'baseline'}>
          <Play size={13} /> Parent replay
        </button>
        {onRecompare && (
          <button type="button" className={styles.frameCoachButton} onClick={onRecompare} disabled={recompareBusy} title="Run another fresh matched comparison of both brains on this practice board">
            <RotateCcw size={13} /> {recompareBusy ? 'Re-running…' : 'Compare again'}
          </button>
        )}
      </div>
      <details className={styles.referenceDetails}>
        <summary>Run metadata</summary>
        <p className={styles.correctionNote}>
          World {comparison.worldVersion} · Controller {comparison.controllerVersion} · Rival {typeof comparison.rival === 'string' ? comparison.rival : 'learned'}
        </p>
        <p className={styles.correctionNote}>
          Parent weights <code>{comparison.baseline.weightsHash.slice(0, 18)}</code> · Trained weights <code>{comparison.trained.weightsHash.slice(0, 18)}</code>
        </p>
        <p className={styles.correctionNote}>
          Recoveries {comparison.baseline.recoveries} → {comparison.trained.recoveries}
        </p>
      </details>
    </section>
  )
}
