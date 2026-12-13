export const GUIDED_FIRST_LOOP_STORAGE_KEY = 'clawdy_guided_first_loop_v1'

export type GuidedFirstLoopStoredState = 'unseen' | 'dismissed' | 'done'
export type GuidedFirstLoopStep = 'doctrine' | 'approve' | 'train' | 'training' | 'compare'

export const GUIDED_EXAMPLE_DOCTRINES = [
  'Hug the low road and grab everything, but bank before the flood.',
  'Play cautiously, stay dry, and never risk the cargo.',
  'Race the rival to every core, even if it costs battery.',
] as const

export function parseGuidedFirstLoopState(raw: string | null): GuidedFirstLoopStoredState {
  if (raw === 'dismissed' || raw === 'done') return raw
  return 'unseen'
}

export function shouldStartGuidedFirstLoop(input: {
  storedState: GuidedFirstLoopStoredState
  hasCompletedRun: boolean
  hasOwnBrain: boolean
  bootedSharedReplay: boolean
}): boolean {
  return input.storedState === 'unseen'
    && !input.hasCompletedRun
    && !input.hasOwnBrain
    && !input.bootedSharedReplay
}


export type GuidedFirstLoopUiStatus = 'idle' | 'generating' | 'active' | 'inactive' | 'dismissed' | 'done'

/**
 * Whether the guide owns the first-arrival run behavior. Once active it keeps
 * owning arrival even after training creates the player's first brain; otherwise
 * the legacy first-run autostart would fire immediately after Train and bury
 * the comparison the guide exists to show.
 */
export function shouldReserveGuidedFirstLoop(input: {
  status: GuidedFirstLoopUiStatus
  eligible: boolean
  authoredWorld: boolean
}): boolean {
  if (!input.authoredWorld) return false
  if (input.status === 'generating' || input.status === 'active') return true
  return input.status === 'idle' && input.eligible
}

/**
 * The legacy first-visit Clash autostart is helpful on a normal boot but is
 * actively harmful on a shared-replay boot: the replay fetch is asynchronous,
 * so an auto-started live run can make `reviewFrom` reject the shared recording
 * before the player ever sees it. Shared-replay conversion is explicit instead.
 */
export function shouldAutoStartFirstClash(input: {
  bootedSharedReplay: boolean
  guidedFirstLoopExpected: boolean
  competeSelected: boolean
  firstClashStarted: boolean
}): boolean {
  return !input.bootedSharedReplay
    && !input.guidedFirstLoopExpected
    && !input.competeSelected
    && !input.firstClashStarted
}

/**
 * Exactly one coaching action — the doctrine — starts the loop. Approval and
 * training are review/commit steps, not additional coaching instructions.
 */
export function guidedFirstLoopStep(input: {
  exampleCount: number
  approvedCount: number
  isTraining: boolean
  hasComparison: boolean
}): GuidedFirstLoopStep {
  if (input.hasComparison) return 'compare'
  if (input.isTraining) return 'training'
  if (input.exampleCount === 0) return 'doctrine'
  if (input.approvedCount === 0) return 'approve'
  return 'train'
}
