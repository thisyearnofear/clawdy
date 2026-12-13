import type { ArenaRecording, ArenaScenario } from './arenaEpisode'
import { isEvaluationScenario } from './arenaScenarios'
import type { ArenaMotion } from './arenaPhysics'
import { ArenaRunner, type EntrantPolicyOption } from './arenaPolicy'
import type { PolicyCheckpoint } from './policyModel'

/**
 * Generate one complete practice recording at runtime. This is the guided
 * first loop's prepared episode: deterministic sim output, never a shipped
 * canned replay asset. The motion instance is isolated and disposed here, so
 * the live arena's physics world is neither reused nor mutated.
 */
export async function generatePracticeRecording(
  checkpoint: PolicyCheckpoint,
  scenario: ArenaScenario,
  createMotion: () => ArenaMotion,
  options: { rival: EntrantPolicyOption; controllerVersion: string; signal?: AbortSignal },
): Promise<ArenaRecording> {
  if (scenario.split !== 'practice' || isEvaluationScenario(scenario.id)) {
    throw new Error('Guided practice generation requires a practice scenario')
  }
  const frozenScenario = structuredClone(scenario)
  const frozenCheckpoint = structuredClone(checkpoint)
  const rival = structuredClone(options.rival)
  const signal = options.signal
  signal?.throwIfAborted()
  const motion = createMotion()
  try {
    if (motion.version !== options.controllerVersion) {
      throw new Error('Guided practice controller does not match the live course')
    }
    const runner = new ArenaRunner(frozenScenario, {
      champion: { strategy: 'learned', checkpoint: frozenCheckpoint },
      rival,
    }, motion)
    while (!runner.finished) {
      signal?.throwIfAborted()
      runner.advanceTicks(Math.min(100, frozenScenario.durationTicks - runner.peek().tick))
      await new Promise<void>(resolve => setTimeout(resolve, 0))
    }
    signal?.throwIfAborted()
    return runner.recording()
  } finally {
    motion.dispose()
  }
}
