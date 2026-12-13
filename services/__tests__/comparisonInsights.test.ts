import { describe, expect, it } from 'vitest'
import type { ArenaRecording, ArenaScenario } from '../arenaEpisode'
import { deriveComparisonInsights, outcomeFacts } from '../comparisonInsights'
import type { PracticeComparison, PracticeRunEvidence } from '../practiceComparison'

const scenario = {
  id: 'insight-practice',
  worldVersion: 'insight-v1',
  split: 'practice',
  seed: 1,
  durationTicks: 100,
  nodes: [
    { id: 'a', position: [0, 0, 0] },
    { id: 'b', position: [1, 0, 0] },
  ],
  edges: [
    { id: 'dry-edge', from: 'a', to: 'b', travelTicks: 10, floodable: false },
    { id: 'flood-edge', from: 'b', to: 'a', travelTicks: 10, floodable: true },
  ],
  entrants: [
    { id: 'champion', baseNode: 'a', policyVersion: 'test' },
    { id: 'rival', baseNode: 'b', policyVersion: 'test' },
  ],
  resources: [{ id: 'core', nodeId: 'b', value: 1 }],
  floods: [{ startTick: 5, endTick: 18 }],
} as unknown as ArenaScenario

function state(
  tick: number,
  flooded: boolean,
  edgeId: string | null,
  events: unknown[] = [],
) {
  return {
    tick,
    status: tick >= 100 ? 'finished' : 'running',
    winner: null,
    weather: { flooded, drainedUntilTick: 0 },
    agents: [
      {
        id: 'champion',
        transit: edgeId === null ? null : { edgeId, from: 'a', to: 'b', progressUnits: 1, requiredUnits: 10 },
        banked: 0,
        cargo: 0,
        recoveries: 0,
      },
      { id: 'rival', transit: null, banked: 0, cargo: 0, recoveries: 0 },
    ],
    resources: [],
    events,
  }
}

function recording(frames: ReturnType<typeof state>[]): ArenaRecording {
  return {
    schemaVersion: 'arena-recording-v1',
    rulesVersion: 'test-rules',
    controllerVersion: 'test-controller',
    scenario,
    finalTick: frames[frames.length - 1]?.tick ?? 0,
    batches: [],
    checkpoints: frames.map(frame => ({ state: frame })),
  } as unknown as ArenaRecording
}

function runEvidence(overrides: Partial<PracticeRunEvidence>): PracticeRunEvidence {
  return {
    checkpointId: 'test',
    checkpointName: 'Test',
    weightsHash: 'hash',
    banked: 0,
    rivalBanked: 0,
    winner: null,
    recoveries: 0,
    recording: recording([state(0, false, null)]),
    decisions: [],
    ...overrides,
  }
}

describe('comparison outcome facts', () => {
  it('derives bank timing, flood exposure, flooded choices, rejections, and bump cargo from evidence', () => {
    const events = [
      { type: 'bump', tick: 12, winnerId: 'rival', loserId: 'champion', stolen: 2 },
      { type: 'bump', tick: 14, winnerId: 'champion', loserId: 'rival', stolen: 1 },
    ]
    const evidence = recording([
      state(0, false, null),
      state(5, true, 'flood-edge'),
      state(10, true, 'flood-edge'),
      state(15, true, 'dry-edge'),
      state(20, false, 'flood-edge', events),
    ])
    const run = runEvidence({
      recording: evidence,
      recoveries: 2,
      decisions: [
        { tick: 5, action: { type: 'move', edgeId: 'flood-edge' }, accepted: true },
        { tick: 10, action: { type: 'bank' }, accepted: true },
        { tick: 15, action: { type: 'move', edgeId: 'dry-edge' }, accepted: true },
        { tick: 20, action: { type: 'move', edgeId: 'flood-edge' }, accepted: true },
        { tick: 25, action: { type: 'wait' }, accepted: false },
      ],
    })

    expect(outcomeFacts(run, scenario)).toEqual({
      firstBankTick: 10,
      floodExposureTicks: 10,
      floodedRouteDecisions: 1,
      recoveries: 2,
      rejectedDecisions: 1,
      cargoLostToBumps: 2,
      cargoStolenInBumps: 1,
    })
  })
})

function comparisonWithFacts(parent: Partial<PracticeRunEvidence>, trained: Partial<PracticeRunEvidence>): PracticeComparison {
  const baseline = runEvidence(parent)
  const child = runEvidence(trained)
  return {
    scenarioId: scenario.id,
    worldVersion: scenario.worldVersion,
    controllerVersion: 'test-controller',
    rival: 'safe',
    baseline,
    trained: child,
    bankedDelta: child.banked - baseline.banked,
    firstDivergence: null,
  }
}

describe('comparison insight facts', () => {
  it('turns improved supporting outcomes into player-readable facts', () => {
    const parentRecording = recording([
      state(0, false, null),
      state(5, true, 'flood-edge'),
      state(45, true, 'flood-edge'),
    ])
    const trainedRecording = recording([
      state(0, false, null),
      state(5, true, 'dry-edge'),
      state(15, true, 'dry-edge'),
    ])
    const comparison = comparisonWithFacts({
      recording: parentRecording,
      recoveries: 2,
      decisions: [
        { tick: 5, action: { type: 'move', edgeId: 'flood-edge' }, accepted: true },
        { tick: 10, action: { type: 'move', edgeId: 'flood-edge' }, accepted: true },
        { tick: 40, action: { type: 'bank' }, accepted: true },
      ],
    }, {
      recording: trainedRecording,
      recoveries: 1,
      decisions: [
        { tick: 5, action: { type: 'move', edgeId: 'dry-edge' }, accepted: true },
        { tick: 20, action: { type: 'bank' }, accepted: true },
      ],
    })

    const insights = deriveComparisonInsights(comparison)
    const byKey = new Map(insights.facts.map(fact => [fact.key, fact]))
    expect(byKey.get('firstBank')).toMatchObject({ direction: 'better', changed: true, text: 'First bank 1.0s sooner' })
    expect(byKey.get('floodExposure')).toMatchObject({ direction: 'better', changed: true, text: '~2.0s less flood exposure' })
    expect(byKey.get('floodedRouteDecisions')).toMatchObject({ direction: 'better', changed: true, text: '2 fewer flooded-route choices' })
    expect(byKey.get('recoveries')).toMatchObject({ direction: 'better', changed: true, text: '1 fewer recovery' })
    expect(byKey.get('firstBank')?.detail).toContain('Parent banked at 2.0s')
    expect(byKey.get('firstBank')?.detail).toContain('trained banked at 1.0s')
  })

  it('marks unchanged outcomes as same rather than inventing improvement', () => {
    const shared = recording([state(0, false, null)])
    const comparison = comparisonWithFacts({ recording: shared }, { recording: shared })
    const insights = deriveComparisonInsights(comparison)
    expect(insights.facts.every(fact => fact.direction === 'same')).toBe(true)
    expect(insights.facts.every(fact => !fact.changed)).toBe(true)
  })

  it('keeps one-tick bank timing changes at decision-resolution precision', () => {
    const comparison = comparisonWithFacts({
      decisions: [{ tick: 21, action: { type: 'bank' }, accepted: true }],
    }, {
      decisions: [{ tick: 20, action: { type: 'bank' }, accepted: true }],
    })
    const firstBank = deriveComparisonInsights(comparison).facts.find(fact => fact.key === 'firstBank')
    expect(firstBank?.text).toBe('First bank 0.05s sooner')
  })

  it('reports worse cargo protection and stronger stealing separately', () => {
    const parentEvents = [{ type: 'bump', tick: 8, winnerId: 'rival', loserId: 'champion', stolen: 1 }]
    const trainedEvents = [
      { type: 'bump', tick: 8, winnerId: 'rival', loserId: 'champion', stolen: 3 },
      { type: 'bump', tick: 9, winnerId: 'champion', loserId: 'rival', stolen: 2 },
    ]
    const comparison = comparisonWithFacts({
      recording: recording([state(0, false, null, parentEvents)]),
    }, {
      recording: recording([state(0, false, null, trainedEvents)]),
    })
    const byKey = new Map(deriveComparisonInsights(comparison).facts.map(fact => [fact.key, fact]))
    expect(byKey.get('cargoLost')).toMatchObject({ direction: 'worse', text: '2 more cargo lost in bumps' })
    expect(byKey.get('cargoStolen')).toMatchObject({ direction: 'better', text: 'Stole 2 more cargo in bumps' })
  })
})
