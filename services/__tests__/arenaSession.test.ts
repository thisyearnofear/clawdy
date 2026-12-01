import { describe, expect, it, vi } from 'vitest'
import { ArenaSession } from '../arenaSession'
import { ArenaRunner } from '../arenaPolicy'
import type { ArenaCourse } from '../arenaCourse'
import type { ArenaMotion } from '../arenaPhysics'
import type { LiveCallPreference } from '../liveCall'

function setup() {
  const course: ArenaCourse = {
    config: { id: 'fixture', name: 'Fixture', terrain: { url: '/fixture-terrain.glb', sha256: 'fixture' } },
    center: [0, 0, 0], floodZones: [],
    scenario: {
      id: 'session-fixture', worldVersion: 'fixture-v1', split: 'practice', seed: 1, durationTicks: 20,
      nodes: [{ id: 'a', position: [0, 0, 0] }, { id: 'b', position: [1, 0, 0] }, { id: 'c', position: [0, 0, 1] }],
      edges: [
        { id: 'road', from: 'a', to: 'b', travelTicks: 5, floodable: false },
        { id: 'road2', from: 'a', to: 'c', travelTicks: 5, floodable: false },
      ],
      entrants: [{ id: 'champion', baseNode: 'a', policyVersion: 'test' }, { id: 'rival', baseNode: 'b', policyVersion: 'test' }],
      resources: [{ id: 'core', nodeId: 'b', value: 1 }, { id: 'core2', nodeId: 'c', value: 1 }], floods: [],
    },
  }
  const motion: ArenaMotion = {
    version: 'test-motion-v1', reset: vi.fn(), recover: vi.fn(), dispose: vi.fn(),
    step: targets => targets.map(target => ({ ...target, grounded: true, rotation: [0, 0, 0, 1] as [number, number, number, number] })),
  }
  const session = new ArenaSession(course, motion)
  return { session, motion }
}

describe('application episode session', () => {
  it('waits for start, freezes policy selection while active, and pauses without consuming time', () => {
    const { session } = setup()
    session.advanceMicroseconds(500000)
    expect(session.getSnapshot().episode.tick).toBe(0)
    session.selectPolicy('champion', 'weather')
    session.start()
    expect(() => session.selectPolicy('champion', 'greedy')).toThrow('locked')
    session.advanceMicroseconds(250000) // 5 ticks of debt, capped at 5/frame
    expect(session.liveEpisode().tick).toBe(5)
    session.advanceMicroseconds(0)
    expect(session.liveEpisode().tick).toBe(5)
    session.pause()
    expect(session.getSnapshot().episode.tick).toBe(5)
    session.advanceMicroseconds(500000)
    expect(session.getSnapshot().episode.tick).toBe(5)
    session.start()
    session.advanceMicroseconds(250000)
    session.advanceMicroseconds(0)
    expect(session.liveEpisode().tick).toBe(10)
    session.dispose()
  })

  it('bounds per-frame work without discarding accumulated time', () => {
    const { session } = setup()
    session.start()
    session.advanceMicroseconds(1000000)
    expect(session.liveEpisode().tick).toBe(5)
    session.advanceMicroseconds(0)
    expect(session.liveEpisode().tick).toBe(10)
    session.advanceMicroseconds(0)
    expect(session.liveEpisode().tick).toBe(15)
    // Drain remaining debt across pumps until the short fixture finishes.
    for (let i = 0; i < 8; i++) session.advanceMicroseconds(0)
    expect(session.getSnapshot().phase).toBe('finished')
    expect(session.getSnapshot().episode.tick).toBe(20)
    session.dispose()
  })

  it('keeps match time proportional to wall time within the per-frame cap', () => {
    const { session } = setup()
    session.start()
    // Four frames each carrying exactly one cap of debt (5 ticks at 1×).
    // One second of wall time must become one second of match time — the
    // per-frame budget bounds work per pump, it must not stretch the match.
    for (let i = 0; i < 4; i++) session.advanceMicroseconds(250000)
    expect(session.getSnapshot().episode.tick).toBe(20)
    expect(session.getSnapshot().phase).toBe('finished')
    session.dispose()
  })

  it('keeps liveEpisode fresh while throttling React HUD publishes', () => {
    const { session } = setup()
    const notify = vi.fn()
    session.subscribe(notify)
    session.start()
    // First decision tick usually opens a transit — that is a legitimate HUD publish.
    session.advanceMicroseconds(50000)
    expect(session.liveEpisode().tick).toBe(1)
    notify.mockClear()
    // Same edge / same HUD bucket for ticks 2–4: canvas advances, React stays quiet.
    session.advanceMicroseconds(50000)
    session.advanceMicroseconds(50000)
    session.advanceMicroseconds(50000)
    expect(session.liveEpisode().tick).toBe(4)
    expect(session.getSnapshot().episode.tick).toBe(1)
    expect(notify).not.toHaveBeenCalled()
    session.advanceMicroseconds(50000) // tick 5 → new decision-cadence bucket
    expect(session.liveEpisode().tick).toBe(5)
    expect(session.getSnapshot().episode.tick).toBe(5)
    expect(notify).toHaveBeenCalled()
    session.dispose()
  })

  it('reviews recorded frames without advancing the live authority and resets cleanly', () => {
    const { session } = setup()
    session.start()
    session.advanceMicroseconds(250000)
    expect(() => session.review()).toThrow('Pause')
    session.pause()
    const paused = session.getSnapshot().episode
    session.review()
    expect(session.getSnapshot().phase).toBe('review')
    expect(session.getSnapshot().episode.tick).toBe(0)
    session.seek(1)
    expect(session.getSnapshot().episode).toEqual(paused)
    session.advanceMicroseconds(500000)
    expect(session.getSnapshot().episode).toEqual(paused)
    expect(() => session.seek(999)).toThrow()
    session.returnToRun()
    expect(session.getSnapshot().phase).toBe('paused')
    expect(session.getSnapshot().episode).toEqual(paused)
    session.reset()
    expect(session.getSnapshot()).toMatchObject({ phase: 'ready', replayLength: 0, replayIndex: 0, error: null })
    expect(session.getSnapshot().episode.tick).toBe(0)
    session.dispose()
  })

  it('reviews an external recording (tournament match) and returns to the prior phase', () => {
    const { session } = setup()
    // Build a recording outside the session — the same shape a bracket match produces.
    const runner = new ArenaRunner({
      id: 'external-match', worldVersion: 'fixture-v1', split: 'evaluation', seed: 3, durationTicks: 20,
      nodes: [{ id: 'a', position: [0, 0, 0] }, { id: 'b', position: [1, 0, 0] }, { id: 'c', position: [0, 0, 1] }],
      edges: [
        { id: 'road', from: 'a', to: 'b', travelTicks: 5, floodable: false },
        { id: 'road2', from: 'a', to: 'c', travelTicks: 5, floodable: false },
      ],
      entrants: [{ id: 'champion', baseNode: 'a', policyVersion: 'test' }, { id: 'rival', baseNode: 'b', policyVersion: 'test' }],
      resources: [{ id: 'core', nodeId: 'b', value: 1 }, { id: 'core2', nodeId: 'c', value: 1 }], floods: [],
    }, { champion: 'safe', rival: 'greedy' })
    runner.advanceTicks(20)
    const external = runner.recording()

    // From 'ready': reviewFrom presents the external recording, then returns to 'ready'.
    expect(session.getSnapshot().phase).toBe('ready')
    session.reviewFrom(external)
    expect(session.getSnapshot().phase).toBe('review')
    expect(session.getSnapshot().replayLength).toBe(external.checkpoints.length)
    expect(session.activeRecording()).toBe(external)
    session.seek(external.checkpoints.length - 1)
    expect(session.getSnapshot().episode.status).toBe('finished')
    session.returnToRun()
    expect(session.getSnapshot().phase).toBe('ready')

    // Invalid recordings are rejected without changing state.
    expect(() => session.reviewFrom({ schemaVersion: 'arena-recording-v1', checkpoints: [] } as never)).toThrow('Invalid or empty')
    expect(session.getSnapshot().phase).toBe('ready')
    session.dispose()
  })

  it('reports a simulation failure and releases owned physics once', () => {
    const { session, motion } = setup()
    motion.step = () => { throw new Error('physics failed') }
    session.start()
    session.advanceMicroseconds(50000)
    expect(session.getSnapshot()).toMatchObject({ phase: 'error', error: 'physics failed' })
    session.dispose()
    session.dispose()
    expect(motion.dispose).toHaveBeenCalledTimes(1)
    expect(() => session.start()).toThrow('disposed')
  })

  it('notifies subscribers only on changes and permits unsubscribing', () => {
    const { session } = setup()
    const notify = vi.fn()
    const initial = session.getSnapshot()
    const unsubscribe = session.subscribe(notify)
    session.advanceMicroseconds(100)
    expect(session.getSnapshot()).toBe(initial)
    expect(notify).not.toHaveBeenCalled()
    session.start()
    expect(notify).toHaveBeenCalledTimes(1)
    unsubscribe()
    session.pause()
    expect(notify).toHaveBeenCalledTimes(1)
    session.dispose()
  })

  it('provides frame-level observations during replay review mode', () => {
    const { session } = setup()
    session.start()
    session.advanceMicroseconds(250000)
    session.pause()
    session.review()

    const reviewObs = session.reviewObservation('champion')
    expect(reviewObs).not.toBeNull()
    expect(reviewObs?.schemaVersion).toBe('arena-observation-v2')
    expect(reviewObs?.self.id).toBe('champion')
    expect(reviewObs?.availableActions.length).toBeGreaterThan(0)

    // session.observe also routes to the reviewed frame snapshot
    const currentObs = session.observe('champion')
    expect(currentObs.tick).toBe(session.getSnapshot().episode.tick)

    session.returnToRun()
    expect(session.reviewObservation('champion')).toBeNull()
    session.dispose()
  })

  it('swaps the course while ready and keeps scored mode across reset', () => {
    const { session } = setup()
    session.setScored(true)
    session.start()
    session.advanceMicroseconds(250000)
    session.reset()
    expect(session.getSnapshot()).toMatchObject({ phase: 'ready', scored: true, replayLength: 0 })
    expect(() => session.selectPolicy('champion', 'greedy')).toThrow('scored match')
    session.setScored(false)
    const nextCourse: ArenaCourse = {
      config: { id: 'fixture', name: 'Fixture', terrain: { url: '/fixture-terrain.glb', sha256: 'fixture' } },
      center: [0, 0, 0], floodZones: [],
      scenario: {
        id: 'cloudbank-compete-01', worldVersion: 'fixture-v1', split: 'evaluation', seed: 2, durationTicks: 20,
        nodes: [{ id: 'a', position: [0, 0, 0] }, { id: 'b', position: [1, 0, 0] }, { id: 'c', position: [0, 0, 1] }],
        edges: [
          { id: 'road', from: 'a', to: 'b', travelTicks: 5, floodable: false },
          { id: 'road2', from: 'a', to: 'c', travelTicks: 5, floodable: false },
        ],
        entrants: [{ id: 'champion', baseNode: 'a', policyVersion: 'test' }, { id: 'rival', baseNode: 'b', policyVersion: 'test' }],
        resources: [{ id: 'core', nodeId: 'c', value: 2 }], floods: [{ startTick: 2, endTick: 8 }],
      },
    }
    session.setCourse(nextCourse)
    expect(session.getSnapshot().episode.resources).toHaveLength(1)
    expect(session.getSnapshot().episode.resources[0]?.nodeId).toBe('c')
    session.start()
    expect(() => session.setCourse(nextCourse)).toThrow('after the match')
    session.dispose()
  })

  it('switches to an unscored Rush course while ready and reviews its events', () => {
    const { session } = setup()
    const original = session.recording().scenario
    const rushCourse: ArenaCourse = {
      config: { id: 'fixture', name: 'Rush fixture', terrain: { url: '/fixture-terrain.glb', sha256: 'fixture' } },
      center: [0, 0, 0],
      floodZones: [],
      scenario: {
        ...original,
        id: 'session-rush-fixture',
        resources: original.resources.map((resource, index) => index === 0 ? { ...resource, spawnTick: 5 } : resource),
        rush: { contactRadiusM: 1.1, bumpStaggerTicks: 24, bumpCooldownTicks: 60 },
      },
    }
    session.setCourse(rushCourse)
    session.setScored(false)
    expect(session.getSnapshot()).toMatchObject({ phase: 'ready', scored: false })
    expect(session.recording().scenario.id).toBe('session-rush-fixture')
    session.start()
    while (session.getSnapshot().phase === 'running') session.advanceMicroseconds(1_000_000)
    const recording = session.recording()
    expect(recording.scenario.id).toBe('session-rush-fixture')
    expect(recording.checkpoints.at(-1)?.state.events?.some(event => event.type === 'core_spawn')).toBe(true)
    session.review()
    session.seek(recording.checkpoints.length - 1)
    expect(session.getSnapshot().episode.events).toEqual(recording.checkpoints.at(-1)?.state.events)
    session.returnToRun()
    session.reset()
    session.setCourse({
      ...rushCourse,
      scenario: { ...original, id: 'session-fixture' },
    })
    expect(session.recording().scenario.rush).toBeUndefined()
    expect(session.getSnapshot().episode.events).toBeUndefined()
    session.dispose()
  })

  it('setSpeed multiplies sim time per pump and widens the catch-up cap', () => {
    const { session } = setup()
    session.start()
    session.setSpeed(4)
    // 250ms wall at 4× = 1000ms sim debt = 20 ticks; the per-frame cap widens
    // to 20 under 4× so the first pump takes all 20.
    session.advanceMicroseconds(250000)
    expect(session.liveEpisode().tick).toBe(20)
    session.advanceMicroseconds(0)
    expect(session.liveEpisode().tick).toBe(20)
    session.dispose()
  })

  it('still emits action_result for outcomes committed inside a multi-tick pump', () => {
    const { session } = setup()
    const seen: number[] = []
    session.on('action_result', event => { seen.push(event.tick) })
    session.start()
    session.setSpeed(4)
    session.advanceMicroseconds(250000) // 20 ticks at 4×; lastOutcome lands on a decision tick inside the window
    session.advanceMicroseconds(0) // flush the rest of the debt
    // The last decision before tick 20 is at tick 15 — under the old
    // same-tick check (outcome.tick === live.tick === 20) it would be dropped.
    expect(seen).toContain(15)
    session.dispose()
  })

  it('skipToTick jumps the running episode synchronously and publishes it', () => {
    const { session } = setup()
    session.start()
    const landed = session.skipToTick(15)
    expect(landed).toBe(15)
    expect(session.liveEpisode().tick).toBe(15)
    expect(session.getSnapshot().episode.tick).toBe(15)
    expect(session.getSnapshot().phase).toBe('running')
    session.dispose()
  })

  it('skip while paused lands on a frozen frame and resumes from there', () => {
    const { session } = setup()
    session.start()
    session.advanceMicroseconds(100000)
    session.pause()
    const tickBefore = session.getSnapshot().episode.tick
    session.skipToTick(18)
    expect(session.getSnapshot().phase).toBe('paused')
    expect(session.getSnapshot().episode.tick).toBe(18)
    expect(tickBefore).toBeLessThan(18)
    session.start()
    session.advanceMicroseconds(0)
    expect(session.liveEpisode().tick).toBeGreaterThanOrEqual(18)
    session.dispose()
  })

  it('skipToEnd finishes the episode and emits match_end once', () => {
    const { session } = setup()
    const ends: string[] = []
    session.on('match_end', event => { ends.push(event.outcome) })
    session.start()
    const landed = session.skipToEnd()
    expect(landed).toBe(20)
    expect(session.getSnapshot().phase).toBe('finished')
    expect(ends).toEqual(['finished'])
    // Skipping again must not re-emit or rewind.
    expect(session.skipToEnd()).toBe(20)
    expect(ends).toEqual(['finished'])
    session.dispose()
  })

  it('skip is a no-op outside running/paused phases', () => {
    const { session } = setup()
    expect(session.skipToTick(10)).toBe(0)
    expect(session.getSnapshot().phase).toBe('ready')
    session.dispose()
  })

  it('a skipped run records the same outcome as a watched one — skipping cannot change scoring', () => {
    const watched = setup()
    watched.session.start()
    while (watched.session.getSnapshot().phase === 'running') watched.session.advanceMicroseconds(50000)
    const skipped = setup()
    skipped.session.start()
    skipped.session.skipToEnd()
    const watchedSnap = watched.session.getSnapshot().episode
    const skippedSnap = skipped.session.getSnapshot().episode
    expect(skippedSnap.tick).toBe(watchedSnap.tick)
    expect(skippedSnap.winner).toBe(watchedSnap.winner)
    expect(skippedSnap.agents.map(a => a.banked)).toEqual(watchedSnap.agents.map(a => a.banked))
    watched.session.dispose()
    skipped.session.dispose()
  })
})

describe('ArenaSession.applyLiveCall — sticky divert for unranked runs', () => {
  it('applies a destination preference during a live run', () => {
    const { session } = setup()
    const preference: LiveCallPreference = { calledEdgeId: 'road', preferredNodeId: 'b' }
    expect(() => session.applyLiveCall('champion', preference)).toThrow(/live run/)
    session.start()
    expect(() => session.applyLiveCall('champion', preference)).not.toThrow()
    expect(() => session.applyLiveCall('nobody', preference)).toThrow(/Unknown entrant/)
    session.dispose()
  })

  it('refuses live calls on scored matches', () => {
    const { session } = setup()
    session.setScored(true)
    session.start()
    const preference: LiveCallPreference = { calledEdgeId: 'road', preferredNodeId: 'b' }
    expect(() => session.applyLiveCall('champion', preference)).toThrow(/scored match/)
    session.dispose()
  })
})
