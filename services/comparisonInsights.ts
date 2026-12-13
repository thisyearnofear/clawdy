import type { ArenaRecording, ArenaScenario } from './arenaEpisode'
import { comparisonFrameAt, type PracticeComparison, type PracticeRunEvidence } from './practiceComparison'

const TICKS_PER_SECOND = 20

export interface RunOutcomeFacts {
  firstBankTick: number | null
  floodExposureTicks: number
  floodedRouteDecisions: number
  recoveries: number
  rejectedDecisions: number
  cargoLostToBumps: number
  cargoStolenInBumps: number
}

export type ComparisonFactDirection = 'better' | 'worse' | 'same'

export interface ComparisonFact {
  key: 'firstBank' | 'floodExposure' | 'floodedRouteDecisions' | 'recoveries' | 'cargoLost' | 'cargoStolen'
  label: string
  direction: ComparisonFactDirection
  changed: boolean
  text: string
  detail: string
}

export interface ComparisonInsights {
  parent: RunOutcomeFacts
  trained: RunOutcomeFacts
  facts: ComparisonFact[]
}

function seconds(ticks: number): string {
  return `${(ticks / TICKS_PER_SECOND).toFixed(2).replace(/0$/, '')}s`
}

function plural(count: number, singular: string, pluralWord = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralWord}`
}

function floodableEdges(scenario: ArenaScenario): Set<string> {
  return new Set(scenario.edges.filter(edge => edge.floodable).map(edge => edge.id))
}

function finalEvents(recording: ArenaRecording) {
  return recording.checkpoints[recording.checkpoints.length - 1]?.state.events ?? []
}

function floodExposureTicks(recording: ArenaRecording, scenario: ArenaScenario, agentId: string): number {
  const floodable = floodableEdges(scenario)
  if (floodable.size === 0) return 0
  let total = 0
  for (const [index, frame] of recording.checkpoints.entries()) {
    const state = frame.state
    const nextTick = recording.checkpoints[index + 1]?.state.tick ?? recording.finalTick
    const interval = Math.max(0, nextTick - state.tick)
    if (interval === 0 || !state.weather.flooded) continue
    const agent = state.agents.find(candidate => candidate.id === agentId)
    if (agent?.transit && floodable.has(agent.transit.edgeId)) total += interval
  }
  return total
}

function floodedRouteDecisions(run: PracticeRunEvidence, scenario: ArenaScenario): number {
  const floodable = floodableEdges(scenario)
  if (floodable.size === 0) return 0
  let count = 0
  for (const decision of run.decisions) {
    if (!decision.accepted || decision.action.type !== 'move' || !floodable.has(decision.action.edgeId)) continue
    const frame = comparisonFrameAt(run.recording, decision.tick)
    if (frame?.weather.flooded) count += 1
  }
  return count
}

function bumpCargo(recording: ArenaRecording, agentId: string): { lost: number; stolen: number } {
  let lost = 0
  let stolen = 0
  for (const event of finalEvents(recording)) {
    if (event.type !== 'bump') continue
    if (event.loserId === agentId) lost += event.stolen
    if (event.winnerId === agentId) stolen += event.stolen
  }
  return { lost, stolen }
}

export function outcomeFacts(run: PracticeRunEvidence, scenario: ArenaScenario, agentId = 'champion'): RunOutcomeFacts {
  const cargo = bumpCargo(run.recording, agentId)
  return {
    firstBankTick: run.decisions.find(decision => decision.accepted && decision.action.type === 'bank')?.tick ?? null,
    floodExposureTicks: floodExposureTicks(run.recording, scenario, agentId),
    floodedRouteDecisions: floodedRouteDecisions(run, scenario),
    recoveries: run.recoveries,
    rejectedDecisions: run.decisions.filter(decision => !decision.accepted).length,
    cargoLostToBumps: cargo.lost,
    cargoStolenInBumps: cargo.stolen,
  }
}

function firstBankFact(parent: RunOutcomeFacts, trained: RunOutcomeFacts): ComparisonFact {
  const detail = `Parent ${parent.firstBankTick === null ? 'never banked' : `banked at ${seconds(parent.firstBankTick)}`} · trained ${trained.firstBankTick === null ? 'never banked' : `banked at ${seconds(trained.firstBankTick)}`}`
  if (parent.firstBankTick === null && trained.firstBankTick === null) {
    return { key: 'firstBank', label: 'First bank', direction: 'same', changed: false, text: 'Neither brain banked', detail }
  }
  if (parent.firstBankTick === null) {
    return { key: 'firstBank', label: 'First bank', direction: 'better', changed: true, text: `Trained banked at ${seconds(trained.firstBankTick!)}; parent never did`, detail }
  }
  if (trained.firstBankTick === null) {
    return { key: 'firstBank', label: 'First bank', direction: 'worse', changed: true, text: `Parent banked at ${seconds(parent.firstBankTick)}; trained never did`, detail }
  }
  const delta = parent.firstBankTick - trained.firstBankTick
  if (delta === 0) {
    return { key: 'firstBank', label: 'First bank', direction: 'same', changed: false, text: `Both banked at ${seconds(parent.firstBankTick)}`, detail }
  }
  return {
    key: 'firstBank',
    label: 'First bank',
    direction: delta > 0 ? 'better' : 'worse',
    changed: true,
    text: `First bank ${seconds(Math.abs(delta))} ${delta > 0 ? 'sooner' : 'later'}`,
    detail,
  }
}

function lowerBetterDirection(parentValue: number, trainedValue: number): ComparisonFactDirection {
  const delta = parentValue - trainedValue
  return delta > 0 ? 'better' : delta < 0 ? 'worse' : 'same'
}

export function deriveComparisonInsights(comparison: PracticeComparison): ComparisonInsights {
  const scenario = comparison.baseline.recording.scenario
  const parent = outcomeFacts(comparison.baseline, scenario)
  const trained = outcomeFacts(comparison.trained, scenario)
  const facts: ComparisonFact[] = [firstBankFact(parent, trained)]

  const floodDelta = parent.floodExposureTicks - trained.floodExposureTicks
  facts.push({
    key: 'floodExposure',
    label: 'Flood exposure',
    direction: floodDelta > 0 ? 'better' : floodDelta < 0 ? 'worse' : 'same',
    changed: floodDelta !== 0,
    text: floodDelta === 0
      ? 'Same flood exposure'
      : `~${seconds(Math.abs(floodDelta))} ${floodDelta > 0 ? 'less' : 'more'} flood exposure`,
    detail: `Sampled at decision checkpoints · Parent ~${seconds(parent.floodExposureTicks)} · trained ~${seconds(trained.floodExposureTicks)}`,
  })

  const floodedDelta = parent.floodedRouteDecisions - trained.floodedRouteDecisions
  const floodedCount = Math.abs(floodedDelta)
  facts.push({
    key: 'floodedRouteDecisions',
    label: 'Flooded routes',
    direction: lowerBetterDirection(parent.floodedRouteDecisions, trained.floodedRouteDecisions),
    changed: floodedDelta !== 0,
    text: floodedDelta === 0
      ? 'Same flooded-route choices'
      : `${floodedCount} ${floodedDelta > 0 ? 'fewer' : 'more'} ${floodedCount === 1 ? 'flooded-route choice' : 'flooded-route choices'}`,
    detail: `Parent ${plural(parent.floodedRouteDecisions, 'choice')} · trained ${plural(trained.floodedRouteDecisions, 'choice')}`,
  })

  const recoveryDelta = parent.recoveries - trained.recoveries
  const recoveryCount = Math.abs(recoveryDelta)
  facts.push({
    key: 'recoveries',
    label: 'Recoveries',
    direction: lowerBetterDirection(parent.recoveries, trained.recoveries),
    changed: recoveryDelta !== 0,
    text: recoveryDelta === 0
      ? 'Same recovery count'
      : `${recoveryCount} ${recoveryDelta > 0 ? 'fewer' : 'more'} ${recoveryCount === 1 ? 'recovery' : 'recoveries'}`,
    detail: `Parent ${plural(parent.recoveries, 'recovery', 'recoveries')} · trained ${plural(trained.recoveries, 'recovery', 'recoveries')}`,
  })

  const cargoLostDelta = parent.cargoLostToBumps - trained.cargoLostToBumps
  facts.push({
    key: 'cargoLost',
    label: 'Cargo protection',
    direction: lowerBetterDirection(parent.cargoLostToBumps, trained.cargoLostToBumps),
    changed: cargoLostDelta !== 0,
    text: cargoLostDelta === 0
      ? 'Same cargo loss in bumps'
      : `${Math.abs(cargoLostDelta)} ${cargoLostDelta > 0 ? 'less' : 'more'} cargo lost in bumps`,
    detail: `Parent lost ${parent.cargoLostToBumps} · trained lost ${trained.cargoLostToBumps}`,
  })

  const stolenDelta = trained.cargoStolenInBumps - parent.cargoStolenInBumps
  facts.push({
    key: 'cargoStolen',
    label: 'Steals',
    direction: stolenDelta > 0 ? 'better' : stolenDelta < 0 ? 'worse' : 'same',
    changed: stolenDelta !== 0,
    text: stolenDelta === 0
      ? 'Same cargo stolen in bumps'
      : `Stole ${Math.abs(stolenDelta)} ${stolenDelta > 0 ? 'more' : 'fewer'} cargo in bumps`,
    detail: `Parent stole ${parent.cargoStolenInBumps} · trained stole ${trained.cargoStolenInBumps}`,
  })

  return { parent, trained, facts }
}
