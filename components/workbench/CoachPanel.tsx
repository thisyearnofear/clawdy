'use client'

import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Download, Loader2, Mic, Sparkles, Square, Upload, XCircle } from 'lucide-react'
import { COACHING_RULES, SPECIALIZATION_CHIPS } from '../../services/coachingEngine'
import { BuildScreen } from './BuildScreen'
import { TrainingControls } from './TrainingControls'
import { ForgePanel } from './ForgePanel'
import type { ForgedLook } from '../../services/forgeView'
import type { Build } from '../../services/buildBudget'
import type { RulesetId } from '../../services/chassis'
import type { TrainingConfig } from '../../services/trainingConfig'
import { isEvaluationScenario } from '../../services/arenaScenarios'
import type { ArenaTrainingExample } from '../../services/policyTrainer'
import type { PolicyCheckpoint } from '../../services/policyModel'
import { ConvexLineageBadge } from '../ConvexClientProvider'
import styles from '../environment/ArenaScene.module.css'
import { SyncStatusChip } from './SyncStatusChip'
import { classifyStatusTone, friendlyActionLabel, isExecutableCheckpoint } from './readouts'
import { COACH_GUIDANCE_HINT, coachPanelView } from '../../services/coachPanelView'
import { getOrCreateGuestKey } from '../../services/guestIdentity'

const STATUS_TONE_ICON = {
  success: CheckCircle2,
  caution: AlertTriangle,
  error: XCircle,
  busy: Loader2,
} as const

/** Ordered by preference; MediaRecorder picks the first the browser supports. */
const VOICE_MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
const VOICE_NOTE_MAX_SECONDS = 60

export function CoachPanel({
  activeCheckpoint,
  checkpoints,
  phase,
  coachingLocked,
  trainFocusLine,
  onSelectCheckpoint,
  onExportCheckpoint,
  onImportClick,
  onFileChange,
  fileInputRef,
  onPropose,
  clashText = '',
  onClashTextChange = () => {},
  onDescribeClash = () => {},
  canDescribeClash = false,
  doctrineText = '',
  onDoctrineTextChange = () => {},
  onDescribeDoctrine = () => {},
  canDescribeDoctrine = false,
  promptText,
  onPromptTextChange,
  approvedCount,
  isTraining,
  onTrain,
  examples,
  onToggleApprove,
  onRemoveExample,
  trainMessage,
  build,
  onBuildChange,
  rulesetId,
  trainingConfig,
  onTrainingConfigChange,
  onForgedLookChange,
}: {
  activeCheckpoint: PolicyCheckpoint
  checkpoints: PolicyCheckpoint[]
  phase: string
  coachingLocked: boolean
  trainFocusLine: string | null
  onSelectCheckpoint: (id: string) => void
  onExportCheckpoint: () => void
  onImportClick: () => void
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  fileInputRef: React.RefObject<HTMLInputElement | null>
  onPropose: (text: string) => void
  /** Track A (Nov 2026): describe-a-Clash surface. Optional and default-off so older callers/tests stay valid. */
  clashText?: string
  onClashTextChange?: (text: string) => void
  onDescribeClash?: (text: string) => void
  canDescribeClash?: boolean
  /** Track B (Nov 2026): describe-a-doctrine surface — drafts measured lessons across the recording under review. */
  doctrineText?: string
  onDoctrineTextChange?: (text: string) => void
  onDescribeDoctrine?: (text: string) => void
  canDescribeDoctrine?: boolean
  promptText: string
  onPromptTextChange: (text: string) => void
  approvedCount: number
  isTraining: boolean
  onTrain: () => void
  examples: ArenaTrainingExample[]
  onToggleApprove: (id: string) => void
  onRemoveExample: (id: string) => void
  trainMessage: string | null
  build: Build
  onBuildChange: (next: Build) => void
  rulesetId?: RulesetId
  trainingConfig: TrainingConfig
  onTrainingConfigChange: (next: TrainingConfig) => void
  /** When provided, shows the Forge panel and reports the champion's forged look (or null). */
  onForgedLookChange?: (look: ForgedLook | null) => void
}) {
  const busy = isTraining || phase === 'running'
  const [voiceState, setVoiceState] = useState<'idle' | 'recording' | 'transcribing'>('idle')
  const [voiceAvailable, setVoiceAvailable] = useState(false)
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [memories, setMemories] = useState<string[]>([])

  // Supermemory coach memory (Build Break): recall what this device's coach
  // already learned. Silent no-op when the route is unconfigured or empty.
  useEffect(() => {
    let cancelled = false
    const scope = getOrCreateGuestKey()
    fetch(`/api/coach-memory?scope=${encodeURIComponent(scope)}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (cancelled || d?.configured !== true || !Array.isArray(d.memories)) return
        setMemories(d.memories.filter((m: unknown): m is string => typeof m === 'string').slice(0, 5))
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let cancelled = false
    const supported = typeof navigator !== 'undefined'
      && !!navigator.mediaDevices?.getUserMedia
      && typeof MediaRecorder !== 'undefined'
    if (!supported) return
    fetch('/api/coach-transcribe', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (!cancelled && d?.configured === true) setVoiceAvailable(true) })
      .catch(() => {})
    return () => {
      cancelled = true
      if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop()
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current)
    }
  }, [])

  async function uploadVoiceNote(blob: Blob) {
    try {
      const res = await fetch('/api/coach-transcribe', {
        method: 'POST',
        headers: { 'Content-Type': blob.type || 'application/octet-stream' },
        body: blob,
      })
      const data = (await res.json().catch(() => null)) as { text?: string; error?: string } | null
      if (res.ok && typeof data?.text === 'string' && data.text.trim()) {
        const note = data.text.trim()
        onPromptTextChange(promptText.trim() ? `${promptText.trim()} ${note}` : note)
        setVoiceError(null)
      } else {
        setVoiceError(
          data?.error === 'no-speech-detected'
            ? 'Didn’t catch that — try again or type your note.'
            : 'Voice transcription is unavailable — type your note instead.',
        )
      }
    } catch {
      setVoiceError('Voice transcription is unavailable — type your note instead.')
    } finally {
      setVoiceState('idle')
      recorderRef.current = null
    }
  }

  async function toggleVoiceNote() {
    if (voiceState === 'recording') {
      recorderRef.current?.stop()
      return
    }
    if (voiceState !== 'idle' || !navigator.mediaDevices?.getUserMedia) return
    setVoiceError(null)
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setVoiceError('Microphone unavailable — allow mic access or type your note.')
      return
    }
    const mimeType = VOICE_MIME_CANDIDATES.find(t => MediaRecorder.isTypeSupported(t)) ?? ''
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
    chunksRef.current = []
    recorder.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data) }
    recorder.onstop = () => {
      stream.getTracks().forEach(t => t.stop())
      const type = recorder.mimeType || mimeType || 'audio/webm'
      const blob = new Blob(chunksRef.current, { type })
      chunksRef.current = []
      setVoiceState('transcribing')
      void uploadVoiceNote(blob)
    }
    recorderRef.current = recorder
    recorder.start()
    setVoiceState('recording')
    stopTimerRef.current = setTimeout(() => {
      if (recorder.state !== 'inactive') recorder.stop()
    }, VOICE_NOTE_MAX_SECONDS * 1000)
  }

  const teachableChips = SPECIALIZATION_CHIPS.filter(chip => chip.id !== 'bank-cargo' && chip.id !== 'grab-cores')
  const teachableRules = COACHING_RULES.filter(rule => rule.id !== 'bank-at-capacity' && rule.id !== 'quick-collect')
  const view = coachPanelView({
    exampleCount: examples.length,
    approvedCount,
    coachingLocked,
    syncHasProblem: true,
  })
  return (
    <section className={styles.coachPanel} aria-label="Coach your champion">
      <div className={styles.coachingHeader}>
        <div>
          <h2>Coach</h2>
          <p>Approve the lessons your champion learns from, then train a new brain.</p>
          {trainFocusLine && <p className={styles.focusLine}>{trainFocusLine}</p>}
          <SyncStatusChip quiet={view.syncIsQuiet} />
        </div>
      </div>

      {coachingLocked && (
        <div className={styles.evaluationNotice} role="alert">
          <AlertTriangle size={14} />
          <strong>Scored match</strong>
          <span>Coaching and training stay off here. Switch to Clash to keep teaching it.</span>
        </div>
      )}

      {view.showGuidanceHint && !coachingLocked && (
        <p className={styles.coachingHint}>{COACH_GUIDANCE_HINT}</p>
      )}

      {memories.length > 0 && (
        <details className={styles.guidanceDetails}>
          <summary>Your coach remembers ({memories.length})</summary>
          <ul className={styles.memoryList}>
            {memories.map((memory, index) => <li key={index}>{memory}</li>)}
          </ul>
        </details>
      )}

      <details className={styles.guidanceDetails}>
        <summary>Build your rover</summary>
        <BuildScreen build={build} onChange={onBuildChange} rulesetId={rulesetId} disabled={busy || coachingLocked || (rulesetId === 'skirmish' && phase !== 'ready')} />
      </details>

      <details className={styles.guidanceDetails}>
        <summary>Training controls</summary>
        <TrainingControls config={trainingConfig} onChange={onTrainingConfigChange} disabled={busy || coachingLocked} />
      </details>

      {onForgedLookChange && (
        <details className={styles.guidanceDetails}>
          <summary>Forge your champion</summary>
          <ForgePanel onLookChange={onForgedLookChange} />
        </details>
      )}

      {view.showQueue && (
      <div className={styles.coachingCol}>
        <div className={styles.queueHeader}>
          <h3>Approve ({approvedCount})</h3>
          <button
            className={styles.primaryButton}
            disabled={approvedCount === 0 || isTraining || phase === 'running' || coachingLocked}
            onClick={onTrain}
            title={phase === 'running' ? 'Training unlocks at full time — finish the match to train' : undefined}
            aria-label={phase === 'running' ? `Train (${approvedCount}) — unavailable until the match reaches full time` : undefined}
          >
            <Sparkles size={13} />
            {isTraining ? 'Training…' : `Train (${approvedCount})`}
          </button>
        </div>

        {approvedCount > 0 && phase === 'running' && !coachingLocked && (
          <p className={styles.correctionNote} role="status">
            Training unlocks at full time. Finish this run, or skip ahead from the clock controls.
          </p>
        )}

        <div className={styles.examplesList}>
          {examples.length === 0 ? (
            <div className={styles.exampleEmpty}>
              No lessons yet. <strong>Call a route</strong> while the race runs, or open <strong>Replay</strong> and prefer a
              different one — both queue a lesson here for you to approve.
            </div>
          ) : (
            examples.map(ex => {
              const isEval = isEvaluationScenario(ex.sourceEpisodeId)
              return (
                <div key={ex.id} className={styles.exampleCard} data-approved={ex.approved} data-evaluation={isEval}>
                  <div className={styles.exampleDetails}>
                    {/* Friendly action copy, not "move · cross-vn-cn" — the edge
                        ids are an internal detail the player never chose. */}
                    <strong>
                      {friendlyActionLabel(ex.preferredAction)}
                      {isEval && <span className={styles.evaluationTag}>Match</span>}
                    </strong>
                    <p>{ex.rationale}</p>
                  </div>
                  <div className={styles.exampleActions}>
                    <button
                      className={ex.approved ? styles.approveButton : styles.rejectButton}
                      onClick={() => onToggleApprove(ex.id)}
                      disabled={isEval || busy || coachingLocked}
                      aria-label={isEval ? 'Held-out scenario: cannot approve for training' : ex.approved ? `Unapprove correction at ${(ex.tick / 20).toFixed(1)} seconds` : `Approve correction at ${(ex.tick / 20).toFixed(1)} seconds`}
                      title={isEval ? 'Held-out scenario: cannot approve for training' : ex.approved ? 'Approved for training' : 'Click to approve'}
                    >
                      {ex.approved ? <CheckCircle2 size={13} /> : 'Approve'}
                    </button>
                    <button
                      className={styles.rejectButton}
                      onClick={() => onRemoveExample(ex.id)}
                      disabled={busy || coachingLocked}
                      aria-label={`Remove example at ${(ex.tick / 20).toFixed(1)} seconds`}
                      title="Remove example"
                    >
                      <XCircle size={13} />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
      )}

      {trainMessage && (() => {
        const tone = classifyStatusTone(trainMessage)
        const ToneIcon = STATUS_TONE_ICON[tone]
        return (
          <div className={styles.trainingStatusCard} data-tone={tone} role="status">
            <ToneIcon size={14} className={tone === 'busy' ? styles.statusIconSpin : undefined} aria-hidden />
            <span>{trainMessage}</span>
          </div>
        )
      })()}

      {canDescribeClash && (
        <details className={styles.guidanceDetails}>
          <summary>Describe this Clash</summary>
          <div className={styles.coachingCol}>
            <p className={styles.specializeHint}>Plain language reshapes this unranked Clash — flood timing, core placement, rival temperament. The world, routes and rules stay the same; every core still sits on a station the rovers can reach.</p>
            <form className={styles.promptForm} onSubmit={e => { e.preventDefault(); onDescribeClash(clashText) }}>
              <input
                className={styles.promptInput}
                type="text"
                aria-label="Describe this Clash"
                placeholder="e.g. floods early, one jackpot core in the valley, a greedy rival"
                value={clashText}
                maxLength={600}
                onChange={e => onClashTextChange(e.target.value)}
              />
              <button className={styles.secondaryButton} type="submit" disabled={!clashText.trim()}>
                Reshape arena
              </button>
            </form>
          </div>
        </details>
      )}

      {canDescribeDoctrine && (
        <details className={styles.guidanceDetails}>
          <summary>Describe a doctrine</summary>
          <div className={styles.coachingCol}>
            <p className={styles.specializeHint}>Plain language becomes a playbook — your paragraph drafts lessons at real moments from this run, each showing its measured effect. Approve the ones you want it to learn.</p>
            <form className={styles.promptForm} onSubmit={e => { e.preventDefault(); onDescribeDoctrine(doctrineText) }}>
              <input
                className={styles.promptInput}
                type="text"
                aria-label="Describe a doctrine"
                placeholder="e.g. a greedy scavenger that hugs the low road but panics in floods"
                value={doctrineText}
                maxLength={500}
                onChange={e => onDoctrineTextChange(e.target.value)}
              />
              <button className={styles.secondaryButton} type="submit" disabled={!doctrineText.trim() || busy || coachingLocked}>
                Draft lessons
              </button>
            </form>
          </div>
        </details>
      )}

      <details className={styles.guidanceDetails} open={view.guidanceOpen}>
        <summary>{view.guidanceOpen ? 'How to teach it' : 'Teach another lesson'}</summary>
        <div className={styles.coachingCol}>
          <p className={styles.specializeHint}>Pickup and full-cargo return are shared controller rules — they are not taught here. Coaching changes route preferences, target choices and supported interventions.</p>
          <h3>Specialize</h3>
          <div className={styles.specializeRow}>
            {teachableChips.map(chip => (
              <button
                key={chip.id}
                type="button"
                className={styles.specializeChip}
                onClick={() => onPropose(chip.prompt)}
                disabled={busy || coachingLocked}
                title={chip.blurb}
              >
                <strong>{chip.label}</strong>
                <span>{chip.blurb}</span>
              </button>
            ))}
          </div>
          <h3>Suggest a fix</h3>
          <div className={styles.rulesGrid}>
            {teachableRules.map(rule => (
              <button
                key={rule.id}
                type="button"
                className={styles.ruleButton}
                onClick={() => onPropose(rule.description)}
                disabled={busy || coachingLocked}
              >
                <strong>{rule.label}</strong>
                <span>{rule.description}</span>
              </button>
            ))}
          </div>
          <form className={styles.promptForm} onSubmit={e => { e.preventDefault(); onPropose(promptText) }}>
            <input
              className={styles.promptInput}
              type="text"
              aria-label="Coaching note"
              placeholder={coachingLocked ? 'Coaching is off in a scored match' : 'Or type a note, e.g. take the ridge when it floods'}
              value={promptText}
              disabled={busy || coachingLocked}
              onChange={e => onPromptTextChange(e.target.value)}
            />
            {voiceAvailable && (
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => void toggleVoiceNote()}
                disabled={busy || coachingLocked || voiceState === 'transcribing'}
                aria-label={voiceState === 'recording' ? 'Stop voice note' : 'Record a voice note'}
                title={voiceState === 'recording' ? 'Stop recording' : 'Speak your coaching note — it lands in the note field for review'}
                data-state={voiceState}
              >
                {voiceState === 'recording' ? <Square size={13} /> : voiceState === 'transcribing' ? <Loader2 size={13} className={styles.statusIconSpin} /> : <Mic size={13} />}
                {voiceState === 'recording' ? 'Stop' : voiceState === 'transcribing' ? 'Hearing…' : 'Voice'}
              </button>
            )}
            <button className={styles.secondaryButton} type="submit" disabled={!promptText.trim() || busy || coachingLocked}>
              Propose
            </button>
          </form>
          {voiceError && <p className={styles.correctionNote} role="alert">{voiceError}</p>}
        </div>
      </details>

      <details className={styles.referenceDetails}>
        <summary>Brains, storage &amp; sync</summary>
        <div className={styles.checkpointMeta}>
          <label>
            Active brain:
            <select
              className={styles.checkpointSelect}
              value={activeCheckpoint.id}
              disabled={busy}
              onChange={e => onSelectCheckpoint(e.target.value)}
            >
              {checkpoints.map(c => <option key={c.id} value={c.id}>{isExecutableCheckpoint(c) ? c.name : `${c.name} (view-only)`}</option>)}
            </select>
          </label>
          <div className={styles.checkpointActions}>
            <button
              type="button"
              className={styles.actionButtonSmall}
              onClick={onExportCheckpoint}
              title="Download active checkpoint JSON file"
            >
              <Download size={13} /> Export JSON
            </button>
            <button
              type="button"
              className={styles.actionButtonSmall}
              onClick={onImportClick}
              disabled={busy}
              title="Import trained checkpoint JSON file"
            >
              <Upload size={13} /> Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={onFileChange}
            />
          </div>
        </div>
        <div className={styles.checkpointActions}>
          <ConvexLineageBadge />
        </div>
      </details>
    </section>
  )
}
