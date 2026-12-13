import { describe, expect, it, vi } from 'vitest'
import type { ArenaScenario } from '../arenaEpisode'
import type { ArenaMotion } from '../arenaPhysics'
import { guidedFirstLoopStep, parseGuidedFirstLoopState, shouldAutoStartFirstClash, shouldReserveGuidedFirstLoop, shouldStartGuidedFirstLoop } from '../guidedFirstLoop'
import { generatePracticeRecording } from '../practiceRecording'
import { SEASON_0_STARTER_CHECKPOINT } from '../starterCheckpoint'

const scenario: ArenaScenario = {
  id: 'guided-practice-fixture', worldVersion: 'guided-fixture-v1', split: 'practice', seed: 1, durationTicks: 100,
  nodes: [{ id: 'a', position: [0, 0, 0] }, { id: 'b', position: [1, 0, 0] }, { id: 'c', position: [0, 0, 1] }],
  edges: [
    { id: 'ab', from: 'a', to: 'b', travelTicks: 5, floodable: false },
    { id: 'ac', from: 'a', to: 'c', travelTicks: 5, floodable: false },
  ],
  entrants: [{ id: 'champion', baseNode: 'a', policyVersion: 'test' }, { id: 'rival', baseNode: 'b', policyVersion: 'test' }],
  resources: [{ id: 'core-b', nodeId: 'b', value: 1 }, { id: 'core-c', nodeId: 'c', value: 1 }],
  floods: [],
}

function motion(): ArenaMotion {
  return {
    version: 'guided-motion-v1', reset: vi.fn(), recover: vi.fn(), dispose: vi.fn(),
    step: targets => targets.map(target => ({ ...target, grounded: true, rotation: [0, 0, 0, 1] as [number, number, number, number] })),
  }
}

describe('guided first-loop state', () => {
  it('only starts for a genuinely new player outside shared-replay boot', () => {
    const base = { storedState: 'unseen' as const, hasCompletedRun: false, hasOwnBrain: false, bootedSharedReplay: false }
    expect(shouldStartGuidedFirstLoop(base)).toBe(true)
    expect(shouldStartGuidedFirstLoop({ ...base, hasCompletedRun: true })).toBe(false)
    expect(shouldStartGuidedFirstLoop({ ...base, hasOwnBrain: true })).toBe(false)
    expect(shouldStartGuidedFirstLoop({ ...base, bootedSharedReplay: true })).toBe(false)
    expect(shouldStartGuidedFirstLoop({ ...base, storedState: 'done' })).toBe(false)
    expect(shouldStartGuidedFirstLoop({ ...base, storedState: 'dismissed' })).toBe(false)
  })

  it('suppresses legacy first-Clash autostart for shared-replay boots', () => {
    const base = { bootedSharedReplay: false, guidedFirstLoopExpected: false, competeSelected: false, firstClashStarted: false }
    expect(shouldAutoStartFirstClash(base)).toBe(true)
    expect(shouldAutoStartFirstClash({ ...base, bootedSharedReplay: true })).toBe(false)
    expect(shouldAutoStartFirstClash({ ...base, guidedFirstLoopExpected: true })).toBe(false)
    expect(shouldAutoStartFirstClash({ ...base, competeSelected: true })).toBe(false)
    expect(shouldAutoStartFirstClash({ ...base, firstClashStarted: true })).toBe(false)
  })

  it('parses only known stored states', () => {
    expect(parseGuidedFirstLoopState(null)).toBe('unseen')
    expect(parseGuidedFirstLoopState('done')).toBe('done')
    expect(parseGuidedFirstLoopState('dismissed')).toBe('dismissed')
    expect(parseGuidedFirstLoopState('corrupt')).toBe('unseen')
  })


  it('keeps arrival reserved after training creates the first brain', () => {
    expect(shouldReserveGuidedFirstLoop({ status: 'active', eligible: false, authoredWorld: true })).toBe(true)
    expect(shouldReserveGuidedFirstLoop({ status: 'generating', eligible: false, authoredWorld: true })).toBe(true)
    expect(shouldReserveGuidedFirstLoop({ status: 'idle', eligible: true, authoredWorld: true })).toBe(true)
    expect(shouldReserveGuidedFirstLoop({ status: 'idle', eligible: false, authoredWorld: true })).toBe(false)
    expect(shouldReserveGuidedFirstLoop({ status: 'inactive', eligible: true, authoredWorld: true })).toBe(false)
    expect(shouldReserveGuidedFirstLoop({ status: 'done', eligible: true, authoredWorld: true })).toBe(false)
    expect(shouldReserveGuidedFirstLoop({ status: 'active', eligible: false, authoredWorld: false })).toBe(false)
  })

  it('moves doctrine → approve → train → training → compare', () => {
    expect(guidedFirstLoopStep({ exampleCount: 0, approvedCount: 0, isTraining: false, hasComparison: false })).toBe('doctrine')
    expect(guidedFirstLoopStep({ exampleCount: 3, approvedCount: 0, isTraining: false, hasComparison: false })).toBe('approve')
    expect(guidedFirstLoopStep({ exampleCount: 3, approvedCount: 1, isTraining: false, hasComparison: false })).toBe('train')
    expect(guidedFirstLoopStep({ exampleCount: 3, approvedCount: 1, isTraining: true, hasComparison: false })).toBe('training')
    expect(guidedFirstLoopStep({ exampleCount: 3, approvedCount: 1, isTraining: false, hasComparison: true })).toBe('compare')
  })
})

describe('runtime guided practice generation', () => {
  it('generates a deterministic finished recording at runtime and disposes isolated motion', async () => {
    const firstMotion = motion()
    const secondMotion = motion()
    const options = { rival: 'poach' as const, controllerVersion: 'guided-motion-v1' }
    const first = await generatePracticeRecording(SEASON_0_STARTER_CHECKPOINT, scenario, () => firstMotion, options)
    const second = await generatePracticeRecording(SEASON_0_STARTER_CHECKPOINT, scenario, () => secondMotion, options)
    expect(first.finalTick).toBe(scenario.durationTicks)
    expect(second).toEqual(first)
    expect(first.scenario.id).toBe(scenario.id)
    expect(first.checkpoints.length).toBeGreaterThan(1)
    expect(firstMotion.dispose).toHaveBeenCalledTimes(1)
    expect(secondMotion.dispose).toHaveBeenCalledTimes(1)
  })

  it('rejects evaluation material before constructing physics', async () => {
    const factory = vi.fn(motion)
    await expect(generatePracticeRecording(
      SEASON_0_STARTER_CHECKPOINT,
      { ...scenario, split: 'evaluation' },
      factory,
      { rival: 'poach', controllerVersion: 'guided-motion-v1' },
    )).rejects.toThrow('practice')
    expect(factory).not.toHaveBeenCalled()
  })
})
