import type { ArenaCourse } from './arenaCourse'
import type { ArenaMotion } from './arenaPhysics'
import type { SurfaceSample } from './worldSurface'
import { type ArenaObservation, type ArenaRecording, type ArenaSnapshot, observeSnapshot } from './arenaEpisode'
import { ArenaRunner, type CollectorStrategy, type EntrantPolicyOption } from './arenaPolicy'
import type { LiveCallPreference } from './liveCall'
import { type PolicyCheckpoint, SEASON_0_BASE_CHECKPOINT } from './policyModel'
import { type ArenaEvent, type ArenaEventListener, type ArenaPhase } from './arenaProtocol'

export type { ArenaPhase, ArenaEvent, ArenaEventListener } from './arenaProtocol'

export interface ArenaSessionView {
  phase: ArenaPhase
  episode: ArenaSnapshot
  policies: Readonly<Record<string, CollectorStrategy>>
  checkpoint: PolicyCheckpoint | null
  replayIndex: number
  replayLength: number
  error: string | null
  scored: boolean
}

/**
 * Soft cap on sim ticks per display frame — prefer smooth catch-up over
 * spikes. 5 ticks = 0.25 s at 20 Hz, matching the render-layer debt cap, so
 * a slow frame still advances at full match speed and leftover debt carries
 * to the next pump instead of slowing the clock.
 */
export const VISUAL_MAX_TICKS_PER_FRAME = 5

/** Playback multipliers the workbench offers. Presentation only — the sim
 *  stays fixed-step and deterministic regardless of pump speed. */
export type SessionSpeed = 1 | 2 | 4
export const SESSION_SPEEDS: readonly SessionSpeed[] = [1, 2, 4]

/** React HUD refresh floor (~decision cadence). Score/flood/phase still publish immediately. */
const HUD_PUBLISH_EVERY_TICKS = 5

function makeMatchId(): string {
  return `match-${Date.now()}-${Math.floor(Math.random() * 1_000_000).toString(36)}`
}

function hudPublishKey(episode: ArenaSnapshot): string {
  const bucket = Math.floor(episode.tick / HUD_PUBLISH_EVERY_TICKS)
  // Intentionally omit energy — it drifts every tick and would defeat the throttle.
  // Agent cards refresh energy on the decision-cadence bucket instead.
  const agents = episode.agents
    .map(agent => `${agent.banked},${agent.cargo},${agent.recoveries},${agent.transit?.edgeId ?? agent.nodeId}`)
    .join(';')
  return `${episode.status}|${bucket}|${episode.weather.flooded ? 1 : 0}|${episode.weather.drainedUntilTick}|${agents}`
}

export class ArenaSession {
  #course: ArenaCourse
  #motion: ArenaMotion
  #runner: ArenaRunner
  #policies: Record<string, CollectorStrategy> = { champion: 'learned', rival: 'poach' }
  #checkpoint: PolicyCheckpoint = SEASON_0_BASE_CHECKPOINT
  #view: ArenaSessionView
  #review: ArenaRecording | null = null
  #returnPhase: 'ready' | 'paused' | 'finished' = 'paused'
  #listeners = new Set<() => void>()
  #eventListeners = new Map<string, Set<ArenaEventListener<ArenaEvent['type']>>>()
  #matchId = makeMatchId()
  #ended = false
  #disposed = false
  #scored = false
  #lastHudKey = ''
  #speed: SessionSpeed = 1

  constructor(course: ArenaCourse, motion: ArenaMotion) {
    this.#course = structuredClone(course)
    this.#motion = motion
    this.#runner = this.#createRunner(this.#policies, this.#checkpoint)
    this.#view = this.#initialView()
  }

  #createRunner(policies: Record<string, CollectorStrategy>, checkpoint: PolicyCheckpoint) {
    const options: Record<string, EntrantPolicyOption> = {}
    for (const [id, strategy] of Object.entries(policies)) {
      if (strategy === 'learned') {
        options[id] = { strategy: 'learned', checkpoint }
      } else {
        options[id] = strategy
      }
    }
    const runner = new ArenaRunner(this.#course.scenario, options, this.#motion)
    runner.setDecisionListener((event) => {
      this.#emit({
        type: 'decision',
        matchId: this.#matchId,
        agentId: event.agentId,
        sequence: event.sequence,
        tick: event.tick,
        action: event.action,
      })
      this.#emit({
        type: 'decision_ack',
        matchId: this.#matchId,
        agentId: event.agentId,
        sequence: event.sequence,
        tick: event.tick,
        accepted: event.outcome.accepted,
        reason: event.outcome.reason,
      })
    })
    return runner
  }

  #initialView(): ArenaSessionView {
    return {
      phase: 'ready',
      episode: this.#runner.snapshot(),
      policies: { ...this.#policies },
      checkpoint: this.#checkpoint,
      replayIndex: 0,
      replayLength: 0,
      error: null,
      scored: this.#scored,
    }
  }

  #assertActive() {
    if (this.#disposed) throw new Error('Arena session is disposed')
  }

  #assertNotScored(action: string) {
    if (this.#scored) throw new Error(`Cannot ${action} on a scored match`)
  }

  #publish(update: Partial<ArenaSessionView>) {
    this.#view = { ...this.#view, ...update }
    for (const listener of this.#listeners) listener()
  }

  #emit(event: ArenaEvent) {
    const listeners = this.#eventListeners.get(event.type)
    if (listeners) {
      for (const listener of listeners) listener(event)
    }
  }

  #emitPhase(previous: ArenaPhase, current: ArenaPhase) {
    if (previous !== current) this.#emit({ type: 'phase', matchId: this.#matchId, previous, current })
  }

  #policyVersion(agentId: string): string {
    const strategy = this.#policies[agentId]
    if (strategy === 'learned') return this.#checkpoint.id
    return strategy
  }

  getSnapshot = () => this.#view

  /**
   * Live episode for WebGL / useFrame consumers. Returns the runner's peeked
   * state while a match is active so the canvas stays smooth without waiting
   * on throttled React publishes (and without a structuredClone every tick).
   */
  liveEpisode = (): ArenaSnapshot => {
    if (this.#view.phase === 'running' || this.#view.phase === 'paused') return this.#runner.peek()
    return this.#view.episode
  }

  /**
   * Fraction (0..1) of the current 50 ms tick interval already elapsed.
   * Render-layer interpolation only — rules, policies, and recordings never
   * read this. Returns 1 outside live play so paused/review/finished views
   * always show the exact committed pose.
   */
  interpolation = (): number => {
    if (this.#view.phase !== 'running') return 1
    return this.#runner.interpolation
  }

  subscribe = (listener: () => void) => {
    this.#assertActive()
    this.#listeners.add(listener)
    return () => { this.#listeners.delete(listener) }
  }

  on<T extends ArenaEvent['type']>(type: T, listener: ArenaEventListener<T>) {
    this.#assertActive()
    if (!this.#eventListeners.has(type)) this.#eventListeners.set(type, new Set())
    this.#eventListeners.get(type)!.add(listener as unknown as ArenaEventListener<ArenaEvent['type']>)
    return () => this.off(type, listener)
  }

  off<T extends ArenaEvent['type']>(type: T, listener: ArenaEventListener<T>) {
    this.#assertActive()
    const listeners = this.#eventListeners.get(type)
    if (listeners) listeners.delete(listener as unknown as ArenaEventListener<ArenaEvent['type']>)
  }

  setScored(scored: boolean) {
    this.#assertActive()
    if (this.#view.phase !== 'ready') throw new Error('Cannot change scored flag after the match has started')
    this.#scored = scored
    this.#publish({ scored })
  }

  setCourse(course: ArenaCourse) {
    this.#assertActive()
    if (this.#view.phase !== 'ready') throw new Error('Cannot change the course after the match has started')
    this.#course = structuredClone(course)
    this.#runner = this.#createRunner(this.#policies, this.#checkpoint)
    this.#publish(this.#initialView())
  }

  get scored() {
    return this.#scored
  }

  get matchId() {
    return this.#matchId
  }

  selectPolicy(agentId: string, strategy: CollectorStrategy, checkpoint?: PolicyCheckpoint) {
    this.#assertActive()
    this.#assertNotScored('change policy')
    if (this.#view.phase !== 'ready') throw new Error('Policy selection is locked until the episode is reset')
    if (!this.#course.scenario.entrants.some(entrant => entrant.id === agentId)) throw new Error('Unknown entrant')
    const policies = { ...this.#policies, [agentId]: strategy }
    if (checkpoint) this.#checkpoint = checkpoint
    const runner = this.#createRunner(policies, this.#checkpoint)
    this.#policies = policies
    this.#runner = runner
    this.#publish(this.#initialView())
    if (this.#view.phase === 'ready' && this.#matchId) {
      this.#emit({ type: 'policy_change', matchId: this.#matchId, agentId, strategy, checkpointId: this.#checkpoint.id })
    }
  }

  setCheckpoint(checkpoint: PolicyCheckpoint) {
    this.#assertActive()
    this.#assertNotScored('change checkpoint')
    if (this.#view.phase !== 'ready') throw new Error('Policy selection is locked until the episode is reset')
    this.#checkpoint = checkpoint
    const runner = this.#createRunner(this.#policies, this.#checkpoint)
    this.#runner = runner
    this.#publish(this.#initialView())
  }

  start() {
    this.#assertActive()
    if (this.#view.phase !== 'ready' && this.#view.phase !== 'paused') throw new Error('Reset the episode before starting another run')
    const previous = this.#view.phase
    this.#lastHudKey = hudPublishKey(this.#view.episode)
    this.#publish({ phase: 'running' })
    this.#emitPhase(previous, 'running')
    const players = this.#course.scenario.entrants.map(entrant => ({
      id: entrant.id,
      policyVersion: this.#policyVersion(entrant.id),
    }))
    const episode = this.#view.episode
    this.#emit({
      type: 'match_start',
      matchId: this.#matchId,
      scenarioId: this.#course.scenario.id,
      rulesVersion: episode.rulesVersion,
      controllerVersion: episode.controllerVersion,
      players,
      scored: this.#scored,
    })
  }

  /**
   * Strong-apply a mid-race Live Call: divert the entrant toward the called
   * destination for the rest of this run. Practice/Rush only — scored Matches
   * refuse it. Preference remembers destination node so sticky divert still
   * fires after the rover leaves the call-time junction.
   */
  applyLiveCall(agentId: string, preference: LiveCallPreference) {
    this.#assertActive()
    this.#assertNotScored('apply a live call')
    if (this.#view.phase !== 'running' && this.#view.phase !== 'paused') {
      throw new Error('Live calls only apply during a live run')
    }
    if (!this.#course.scenario.entrants.some(entrant => entrant.id === agentId)) {
      throw new Error('Unknown entrant')
    }
    this.#runner.forceRoutePreference(agentId, preference)
  }

  pause() {
    this.#assertActive()
    if (this.#view.phase === 'running') {
      const previous = this.#view.phase
      // Flush a detached snapshot so HUD/cards match the live tick after throttle gaps.
      this.#lastHudKey = hudPublishKey(this.#runner.peek())
      this.#publish({ phase: 'paused', episode: this.#runner.snapshot() })
      this.#emitPhase(previous, 'paused')
    }
  }

  advanceMicroseconds(elapsedUs: number) {
    this.#assertActive()
    if (this.#view.phase !== 'running') return
    try {
      const previousPhase = this.#view.phase
      // Fast-forward is an elapsed-time multiplier with a proportionally
      // wider per-frame cap; under it the episode still advances tick-by-tick.
      const ticks = this.#runner.advanceMicroseconds(
        elapsedUs * this.#speed,
        VISUAL_MAX_TICKS_PER_FRAME * this.#speed,
      )
      if (ticks === 0) return
      this.#afterAdvance(previousPhase, ticks)
    } catch (error) {
      this.fail(error instanceof Error ? error.message : 'Simulation failed')
    }
  }

  /**
   * Jump the live episode forward synchronously — deterministic, so the
   * result is identical to having watched it. Allowed while running or
   * paused; a paused run stays paused at the target tick so the user lands
   * on a frozen frame. Returns the tick it settled on.
   */
  skipToTick(targetTick: number) {
    this.#assertActive()
    if (this.#view.phase !== 'running' && this.#view.phase !== 'paused') return this.#runner.peek().tick
    const live = this.#runner.peek()
    const target = Math.min(Math.max(targetTick, live.tick), this.#course.scenario.durationTicks)
    if (target <= live.tick) return live.tick
    const previousPhase = this.#view.phase
    this.#runner.advanceTicks(target - live.tick)
    const now = this.#runner.peek()
    // A skip always lands on a fresh HUD snapshot — publish unconditionally.
    const nextPhase: ArenaPhase = now.status === 'finished' ? 'finished' : this.#view.phase
    this.#lastHudKey = hudPublishKey(now)
    this.#publish({ episode: this.#runner.snapshot(), phase: nextPhase })
    this.#emitPhase(previousPhase, nextPhase)
    this.#emit({ type: 'tick', matchId: this.#matchId, tick: now.tick, episode: now })
    this.#emitActionResults(now, target - live.tick)
    this.#emitMatchEnd(now)
    return now.tick
  }

  skipToEnd() {
    return this.skipToTick(this.#course.scenario.durationTicks)
  }

  setSpeed(speed: SessionSpeed) {
    this.#speed = SESSION_SPEEDS.includes(speed) ? speed : 1
  }

  get speed(): SessionSpeed {
    return this.#speed
  }

  /** Shared tail for pumped and skipped advancement: publish, emit, finish. */
  #afterAdvance(previousPhase: ArenaPhase, ticksAdvanced: number) {
    const live = this.#runner.peek()
    const nextPhase: ArenaPhase = live.status === 'finished' ? 'finished' : 'running'
    const hudKey = hudPublishKey(live)
    // Clone + notify React only when the scorebug / agent cards would change,
    // or on a decision-cadence floor — never every 50 ms tick.
    if (nextPhase === 'finished' || hudKey !== this.#lastHudKey) {
      this.#lastHudKey = hudKey
      this.#publish({ episode: this.#runner.snapshot(), phase: nextPhase })
    } else if (this.#view.phase !== nextPhase) {
      this.#publish({ phase: nextPhase })
    }
    this.#emitPhase(previousPhase, this.#view.phase)
    this.#emit({ type: 'tick', matchId: this.#matchId, tick: live.tick, episode: live })
    this.#emitActionResults(live, ticksAdvanced)
    this.#emitMatchEnd(live)
  }

  /** Emit outcomes committed inside the tick window this pump covered —
   *  multi-tick pumps (catch-up debt, fast-forward) must not drop them. */
  #emitActionResults(live: ReturnType<ArenaRunner['peek']>, ticksAdvanced: number) {
    for (const agent of live.agents) {
      const outcome = agent.lastOutcome
      if (outcome && outcome.tick > live.tick - ticksAdvanced) {
        this.#emit({
          type: 'action_result',
          matchId: this.#matchId,
          agentId: agent.id,
          tick: outcome.tick,
          action: outcome.action,
          accepted: outcome.accepted,
          reason: outcome.reason,
        })
      }
    }
  }

  #emitMatchEnd(live: ReturnType<ArenaRunner['peek']>) {
    if (live.status === 'finished' && !this.#ended) {
      this.#ended = true
      const score: Record<string, number> = {}
      for (const agent of live.agents) score[agent.id] = agent.banked
      this.#emit({ type: 'match_end', matchId: this.#matchId, outcome: 'finished', score })
    }
  }

  fail(message: string) {
    this.#assertActive()
    const previous = this.#view.phase
    this.#publish({ phase: 'error', error: message })
    this.#emitPhase(previous, 'error')
    if (!this.#ended) {
      this.#ended = true
      this.#emit({ type: 'error', matchId: this.#matchId, message })
      this.#emit({ type: 'match_end', matchId: this.#matchId, outcome: 'error', score: {} })
    }
  }

  reset() {
    this.#assertActive()
    this.#runner.reset()
    this.#review = null
    this.#returnPhase = 'paused'
    this.#matchId = makeMatchId()
    this.#ended = false
    this.#lastHudKey = ''
    this.#publish(this.#initialView())
  }

  review() {
    this.#assertActive()
    if (this.#view.phase !== 'paused' && this.#view.phase !== 'finished') throw new Error('Pause or finish the run before reviewing it')
    const previous = this.#view.phase
    this.#returnPhase = this.#view.phase
    this.#review = this.#runner.recording()
    this.#publish({ phase: 'review', episode: structuredClone(this.#review.checkpoints[0].state), replayIndex: 0, replayLength: this.#review.checkpoints.length })
    this.#emitPhase(previous, 'review')
  }

  /**
   * Review an external recording (e.g. a tournament match that did not run in
   * this session). The recording is presented, never re-simulated.
   */
  reviewFrom(recording: ArenaRecording) {
    this.#assertActive()
    if (this.#view.phase === 'running') throw new Error('Pause the run before reviewing a recorded match')
    if (recording?.schemaVersion !== 'arena-recording-v1' || !Array.isArray(recording.checkpoints) ||
        recording.checkpoints.length === 0 || !recording.checkpoints[0]?.state?.agents?.length) {
      if (recording?.schemaVersion !== 'arena-recording-v1') {
        throw new Error(`recording-schema-mismatch (got ${recording?.schemaVersion}, want arena-recording-v1)`)
      }
      throw new Error('Invalid or empty arena recording')
    }
    const previous = this.#view.phase
    if (previous !== 'review') this.#returnPhase = previous === 'error' ? 'paused' : previous
    this.#review = recording
    this.#publish({ phase: 'review', episode: structuredClone(recording.checkpoints[0].state), replayIndex: 0, replayLength: recording.checkpoints.length })
    this.#emitPhase(previous, 'review')
  }

  /** The recording under review, or the live run's recording when not reviewing. */
  activeRecording(): ArenaRecording {
    this.#assertActive()
    return this.#review ?? this.#runner.recording()
  }

  seek(index: number) {
    this.#assertActive()
    if (this.#view.phase !== 'review' || !this.#review || !Number.isSafeInteger(index) || index < 0 || index >= this.#review.checkpoints.length) {
      throw new Error('Invalid replay frame')
    }
    this.#publish({ episode: structuredClone(this.#review.checkpoints[index].state), replayIndex: index })
  }

  returnToRun() {
    this.#assertActive()
    if (this.#view.phase !== 'review') return
    const previous = this.#view.phase
    this.#review = null
    this.#publish({ phase: this.#returnPhase, episode: this.#runner.snapshot(), replayIndex: 0, replayLength: 0 })
    this.#emitPhase(previous, this.#returnPhase)
  }

  reviewObservation(agentId = 'champion', forceDecision = true): ArenaObservation | null {
    this.#assertActive()
    if (this.#view.phase !== 'review' || !this.#review || !this.#view.episode) return null
    return observeSnapshot(this.#course.scenario, this.#view.episode, agentId, { forceDecision })
  }

  observe(agentId: string, options?: { forceDecision?: boolean }): ArenaObservation {
    this.#assertActive()
    if (this.#view.phase === 'review' && this.#view.episode) {
      return observeSnapshot(this.#course.scenario, this.#view.episode, agentId, {
        forceDecision: options?.forceDecision ?? true,
      })
    }
    return this.#runner.observe(agentId, options)
  }

  /** Apply a resolved proximity clash, then publish a fresh snapshot. */
  applyEncounterClash(args: {
    winnerId: string
    loserId: string
    transferCargo: boolean
    staggerTicks: number
  }) {
    this.#assertActive()
    if (this.#view.phase !== 'running' && this.#view.phase !== 'paused') {
      throw new Error('Encounter prizes only apply during an active run')
    }
    const result = this.#runner.applyEncounterClash(args)
    this.#publish({ episode: this.#runner.snapshot() })
    return result
  }

  sampleGround(position: [number, number, number]): SurfaceSample | null {
    this.#assertActive()
    if ('sample' in this.#motion) return (this.#motion as { sample: (pos: [number, number, number], maxDistance?: number) => SurfaceSample | null }).sample(position, 20)
    return null
  }

  recording() {
    this.#assertActive()
    return this.#runner.recording()
  }

  dispose() {
    if (this.#disposed) return
    this.#disposed = true
    this.#listeners.clear()
    this.#eventListeners.clear()
    this.#motion.dispose()
  }
}
