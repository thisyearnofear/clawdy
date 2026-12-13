'use client'

import { Sparkles, X } from 'lucide-react'
import { GUIDED_EXAMPLE_DOCTRINES, type GuidedFirstLoopStep } from '../../services/guidedFirstLoop'
import styles from '../environment/ArenaScene.module.css'

export function FirstLoopGuide({
  step,
  doctrineText,
  onDoctrineTextChange,
  onSubmitDoctrine,
  onDismiss,
  statusMessage = null,
}: {
  step: GuidedFirstLoopStep
  doctrineText: string
  onDoctrineTextChange: (text: string) => void
  onSubmitDoctrine: (text: string) => void
  onDismiss: () => void
  statusMessage?: string | null
}) {
  return (
    <section className={styles.firstLoopGuide} aria-label="Guided first coaching loop">
      <div className={styles.firstLoopHead}>
        <Sparkles size={14} aria-hidden />
        <strong>First lesson</strong>
        <button type="button" className={styles.firstLoopDismiss} onClick={onDismiss} aria-label="Skip guided first lesson">
          <X size={14} />
        </button>
      </div>

      {step === 'doctrine' && (
        <>
          <p>
            We already raced your starter brain in practice. Scrub it if you want — then answer one question:
            <strong> what kind of rover did you try to raise?</strong>
          </p>
          <div className={styles.doctrineExamples}>
            {GUIDED_EXAMPLE_DOCTRINES.map(example => (
              <button key={example} type="button" onClick={() => onDoctrineTextChange(example)}>
                {example}
              </button>
            ))}
          </div>
          <form className={styles.promptForm} onSubmit={event => { event.preventDefault(); onSubmitDoctrine(doctrineText) }}>
            <textarea
              className={styles.guidedDoctrineInput}
              aria-label="What kind of rover did you try to raise?"
              placeholder="Type or edit a doctrine…"
              value={doctrineText}
              maxLength={500}
              rows={3}
              onChange={event => onDoctrineTextChange(event.target.value)}
            />
            <button className={styles.primaryButton} type="submit" disabled={!doctrineText.trim()}>
              Draft measured lessons
            </button>
          </form>
          <small>One doctrine becomes a small set of measured lessons from real recorded decisions. Nothing trains until you approve it.</small>
          {statusMessage && <small role="status">{statusMessage}</small>}
        </>
      )}

      {step === 'approve' && (
        <p>
          <strong>Lessons drafted.</strong> Approve one or two below. Each card is tied to a real moment and shows the measured consequence before you commit it. If the first re-run does not visibly change behavior, approve another measured moment and train again.
        </p>
      )}
      {step === 'train' && (
        <p>
          <strong>Ready.</strong> Press Train below. The brain updates for real; the coaching controls then lock when it competes.
        </p>
      )}
      {step === 'training' && (
        <p>
          <strong>Training real weights…</strong> The arena stays live while the coach worker trains and re-runs both brains.
        </p>
      )}
    </section>
  )
}
