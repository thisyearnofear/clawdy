# Clawdy: Train Your Champion

## Decision and Authority

**Accepted direction: September 5, 2026.** This is the single authoritative product and implementation plan for the repository and the Spatial Intelligence + Generative 3D Hackathon.

**September 18 addendum:** the owner approved a mesh-first playable ground, superseding the original generated-world requirement for the playable course. The active terrain is the Blender-authored `public/terrain/sandstone-basin.glb` used identically for rendering and collision; the Marble world pipeline was retired and removed on September 26, 2026 (git history holds it); the Mint terrain candidate remains in the registry but is not active.

Clawdy is an agent-training league in a physical world. People develop autonomous competitors through coaching and training, then watch frozen versions compete without intervention.

> Teach an agent your approach. Watch it use what it learned when you are no longer allowed to help.

The previous human-driven arena, onchain economy, wallet/session-permission product, named financial agent roles, and Marble-only pivot are retired. They are not alternative modes, compatibility requirements, or fallback product directions. Existing code is material to salvage or replace, not a requirement to preserve the old experience. Git history holds the previous approach.

This document locks the direction; it does not claim the learning loop has been implemented. The documentation consolidation does not remove legacy runtime code, dependencies, configuration, or deployed services.

## Event and Track

- Event: Spatial Intelligence + Generative 3D Hackathon, September 5, 2026, San Francisco.
- Track: **Gaming & Interactive Worlds**.
- Submission deadline in the supplied event brief: 6:00 PM Pacific; two-minute demos run 6:00–7:00 PM. Confirm any schedule updates with the organizers.
- Event technologies: World Labs, Tripo, Mint, and Convex.
- The project owner reports organizer approval to reuse this repository. Disclose the pre-existing foundation and identify the work completed for this event.
- Work is organized as ordered milestones for a solo build, not parallel collaborator workstreams.

## Product Thesis

Clawdy is what happens when you take the strategic depth of a civilization builder, the visceral energy of an arena shooter, and replace the joystick with a training loop. The player does not control their competitor — they develop it, then unleash it.

The loop is:

**Watch → coach → approve examples → train → compete → replay → improve.**

Conversation is the coaching interface. Training makes approved coaching persist in the policy. The physical world provides consequences, constraints, and a visible test of competence. The arena throws variables — flooding, resource scarcity, rival adaptation, terrain costs — that the trained bot must navigate without its coach.

The distinguishing moment is not an agent saying it understands. It is a new checkpoint behaving differently in an unseen scenario, without another instruction. A changed route, a successful recovery, a better-timed intervention, or a fundamentally different collection sequence is the evidence. The drama is watching whether your training held — or whether the arena exposed something your bot was never coached for.

Ambitious product evolution (identity → specialization encounters → league → curriculum) lives in [ROADMAP.md](ROADMAP.md). Season 0 ships the first living slices of that plan without abandoning the learning spine.

#### The Experience

The player's emotional arc:

1. **Investment:** You coach your bot through practice runs, watching it make mistakes you can correct. You approve examples. You train. You feel ownership over a policy that is genuinely different from the one you started with.
2. **Unleashing:** You select a checkpoint and enter a held-out scenario. The coaching controls go dark. The bot is on its own. The arena is live.
3. **Discovery:** The bot encounters a situation it was never trained on — a flood pattern it has not seen, a rival taking an unexpected route, a resource layout that breaks its usual collection sequence. It adapts, or it doesn't. You find out in real time.
4. **Iteration:** You review what happened, identify what the bot should have done differently, and the loop continues.

This is not a game where you win by playing well. It is a game where you win by coaching well. The bot's performance in the arena is a reflection of the quality of your training, not your reflexes.

#### What is the gift

The gift is not the world. The gift is the loop. A child you once were could never quite master a hard arena. You grew up and built a game where you do not play at all — you coach the agent. Then you withdraw, and the game tells you whether your coaching was the bottleneck. The replay is the receipt that proves whether the gift worked.

#### What makes the claim credible

- The training is a real gradient update on real weights — not a saved prompt and not a hand-authored route switch.
- The held-out scenarios are a separate registry in `services/arenaScenarios.ts`. They are never imported into the training set. The split is enforced by the codebase.
- The numbers are reproducible. Re-running `npm run eval:holdout` writes `docs/eval-holdout.json` keyed to a weightsHash. Same hash, same numbers.
- Two comparisons: safe-collector (rule-based fallback) vs trained champion, both against the same greedy rival. Where the trained champion beats the rival, it is the coaching, not the routing, that did the work.
- The claim sentence is itself CI-enforced: the `eval:gate` claims block recomputes from raw match data every run — abstract per-leg parity within 1 banked of the safe teacher plus an identical champion-win set, and a physics no-collapse floor of floor(safe/2) per leg. Product docs may never claim more than the gate enforces; a failing claim is reported, not re-pinned away.
- **Measured status (reference.3 + controller v4, distill `53f3d95c3d9b`, 158 examples):** on unseen abstract layouts the trained student matches the teacher's outcomes — 8/8 legs within 1 banked, an identical champion-win set (3 = 3), totals 35 vs 36 — and beats the untrained baseline on held-out boards (starter CLI delta below). On physics courses it now leads the teacher on the grounded course (28 vs 27) and still trails on held-out family layouts (56 vs 68 — every leg at or above the half-of-safe floor). The gap is disclosed, not hidden: "beats what it was never taught" is claimed only against the untrained baseline and the rival, with teacher parity — never teacher superiority — on the abstract held-out set.

### Product Modes

| Mode | Human role | Agent and world behavior |
| --- | --- | --- |
| Practice | Give goals, demonstrate, pause, and correct decisions. | A known checkpoint acts; observations, actions, and outcomes are recorded. |
| Coaching and training | Review proposed examples, approve or reject them, then train. | An actual learning algorithm updates policy parameters and creates a versioned checkpoint. |
| Match | Select an entrant, start, and watch. | Frozen checkpoints act under common rules; coaching and manual overrides are disabled. |
| Review | Inspect the replay and compare versions. | Recorded actions and state explain what happened; selected mistakes can become practice corrections. |

A practice instruction may immediately redirect an agent, but that is not evidence of learning. The UI must distinguish a live instruction from a change saved through training.

### Two Entry Paths, One Entrant Format

- **Player path:** use the interactive 3D web application. Scrub recorded runs, coach mistakes at specific frames, approve examples, and train in-browser. Checkpoints persist in browser `localStorage` and can be exported as JSON.
- **Builder path:** use a starter to inspect observations, collect data, train supported policies, and evaluate locally. Both produce the same validated policy artifact and use the same match rules. Builder source code runs in the builder's development environment, not as arbitrary uploaded code on the competition host.

Both produce the same validated policy artifact and use the same match rules. Builder source code runs in the builder's development environment, not as arbitrary uploaded code on the competition host.

## Season 0 Scope

Season 0 is a learning-focused exhibition and starter, not a production tournament platform. But it must be a compelling exhibition. A toy graph with one binary decision is not an exhibition — it is a proof of concept. Season 0 must deliver an experience that is genuinely exciting to watch and participate in, even if the scope is bounded.

### The Physical Challenge

The arena is a generated 3D world with real terrain, real collision, and real consequences. The competitor navigates a rich route graph embedded in the world's geometry — not a toy overlay, but a network of paths that traverse slopes, valleys, ridges, and floodable terrain. Multiple resources are distributed across the arena, creating collection routing decisions. The rival competitor is also navigating the same world, creating contention and adaptation pressure.

The arena variables that make each match different:

- **Flooding:** Multiple independent flood zones can activate and deactivate on different schedules. A route that was safe may become impassable mid-match. The drain ability can open a flooded route but costs finite energy.
- **Resource distribution:** Resources are placed at varied positions across the arena. Some are close to base but low-value. Others are distant but high-value. The optimal collection sequence depends on the layout, which changes across scenarios.
- **Energy budget:** Every action costs energy. Longer routes cost more. The drain ability costs energy. The competitor must manage its budget or risk being unable to act late in the match.
- **Rival behavior:** The rival is not static. It collects, banks, and may compete for the same resources. The competitor must adapt to the rival's choices, not just execute a fixed plan.
- **Terrain costs:** Routes that traverse slopes or rough terrain cost more energy than flat routes. Shortcuts exist but may be riskier. The world's geometry creates tradeoffs, not just a graph.

- The result is based on banked resource value at the deadline; equal scores are a draw.
- Vehicle capabilities, initial budgets, collection rules, and ability costs are common to competitors.
- Resources and energy are game values, not tokens or real money.
- The learned behavior is multi-factor route and resource selection conditioned on flooding, energy, rival state, and the objective — not a single binary flood/no-flood decision.
- The first round length, resource values, energy costs, and decision budgets must be measured and frozen in versioned rules before evaluation results are compared.
- The course is a testbed for learning. It is not a separate Storm Run product or a commitment to build a large racing game.

### Scope Discipline

The constraints below protect the integrity of the learning loop, not the minimalism of the implementation. Do not confuse them:

- **Keep:** the authored graph, the shared controller, the edge-based action contract, the small MLP, the deterministic replay, the frozen-weight match boundary, and the structured observation encoder. These are engineering protections that make the learning genuine and the replay trustworthy.
- **Do not minimize the arena to the point where the learning is trivial.** A graph with 6 nodes and one flood flag produces a lookup table, not a trained policy. The arena must be rich enough that a trained checkpoint visibly outperforms an untrained one on held-out scenarios. If a human can solve the optimal policy by inspection, the arena is too simple.
- **Do not add mechanics that bypass the learning loop.** Peripheral features (cosmetics, social, leaderboards) come after the core loop works. But the core loop must work on a rich enough arena that "works" means something.
- **The first acceptance target is a decision complex enough that training genuinely improves it.** Route selection with multiple resources, multiple flood zones, energy budgeting, and rival contention is that kind of decision. A single flood-gated fork is not.

### Learning Contract

Use a small, fixed-architecture decision policy, a shared starting checkpoint, and supervised updates from approved state/action examples for the first implementation. Fine-tuning the shared starting policy is explicitly allowed. A builder should not need hosted inference or a GPU to enter a scored match.

The policy architecture is deliberately small (a 2-layer MLP) so that training runs in-browser and the learning loop is transparent. The small architecture is a constraint on the model, not on the arena. The arena should be rich enough that the small model has something non-trivial to learn — if a 32-feature encoder and 8-class action head can solve the arena by inspection, the arena is too simple, not the model too small.

Select the concrete architecture, training runtime, serialization format, tensor limits, and training resource budget through a minimal training/inference experiment. These are implementation decisions still to be made, not installed capabilities. Freeze them before producing compatible entrant artifacts. Do not start by fine-tuning an LLM or training steering from pixels.

The coaching language model proposes structured corrections. It does not directly execute unreviewed code or update match state. Show the observed situation, chosen action, preferred legal action, and context of the correction. If the system expands a correction into generated examples, label their provenance and let the user inspect them.

A training result must include:

- parent checkpoint and resulting weight hashes;
- architecture, observation, action, and rules versions;
- approved training-example identifiers and dataset version;
- training configuration and seed;
- evaluation results, scenario identifiers, and failure counts;
- enough metadata to reproduce the experiment in the supported runtime.

A changed hash proves an artifact changed, not that it improved. A saved prompt, rule edit, preference slider, or scripted reaction must never be presented as a weight update. Training from scratch is training; updating an existing trained policy is fine-tuning. Neither guarantees improvement.

### Competitive Boundaries

- Scored matches freeze weights and initial policy configuration for their duration.
- No chat intervention, human steering, hosted inference, or external network access by the entrant during a scored match.
- The application may synchronize match events; that does not grant the policy network access.
- Every entrant receives the same permitted class of observations and legal actions.
- Per-match policy memory, if supported, is bounded and reset at match start. Do not allow cross-match hidden learning or weight mutation.
- Season 0 accepts weights for the supported architecture, not arbitrary Python, JavaScript, native binaries, custom executable model operators, or remotely invoked agents.
- Validate format, tensor shapes, finite numeric values, size, versions, and compatibility. Use a data-only loader; do not deserialize executable objects.
- Score validation belongs to the match authority. A browser-reported score is not proof of a trustworthy ranked result.
- Public ranked competition and unrestricted bring-your-own-code hosting require separate infrastructure and review; they are outside this hackathon scope.

## Agent and Simulation Architecture

The protocol contract is defined in [AGENT.md](../AGENT.md). Implement one simulation and policy interface, shared by practice, evaluation, and the rendered match.

```text
Coaching UI or builder workflow
  → reviewed state/action examples
  → training job
  → validated checkpoint + manifest
  → frozen policy runner
  → bounded decisions
  → shared navigation and vehicle controller
  → fixed-step world simulation and action validation
  → observations, results, and replay records
  → rendered world and review UI
```

### Ownership

| Layer | Responsibility |
| --- | --- |
| Coach | Translate human feedback into proposed, reviewable training examples. |
| Learned policy | Choose meaningful targets, routes, and eventually weather interventions. |
| Shared controller | Execute a selected route or action using reliable navigation and vehicle control. |
| Match authority | Own time, permitted observations, action validation, costs, physics, scoring, and termination. |
| Renderer | Present the simulation; camera movement and frame rate must not change outcomes. |
| Convex | Persist and synchronize ownership, examples, job status, checkpoint metadata, match events, and results. |
| Artifact storage | Hold checkpoint data, replay snapshots, and larger assets with explicit ownership and access controls. |

Convex is not the physics loop or automatically a training compute service. Choose the training execution host separately and keep policy execution independent of real-time database latency.

### Spatial Interface

For Season 0, provide structured observations: self state, legal targets, public route topology and current traversal costs, visible rival information, current weather, ability availability, and previous action outcomes. An authored navigation graph aligned to the actual collider is acceptable and must be disclosed. Do not claim general understanding of arbitrary splat worlds or visual end-to-end control.

Do not expose future random events, held-out evaluation seeds, another policy's internal state, or unrestricted world mutation. The actor identity is bound by the runner, not accepted as a self-asserted payload field.

### Simulation and Replay Requirements

- Separate a fixed physics/simulation step from a bounded policy-decision cadence and display frame rate.
- Use explicit simulation time for gameplay timers and energy/vitality changes.
- Seed scenario randomness; do not rely on untracked wall-clock or random calls for scored behavior.
- Version the world assets, colliders, route graph, physics/runtime configuration, and scoring rules.
- Record observations or their reproducible inputs, submitted and accepted actions, rejection reasons, state snapshots, termination, and results.
- Use recorded state for reliable replay. A seed alone does not establish cross-device physics determinism.
- Evaluation runs must use the same controlled simulation/runtime configuration. The local harness and rendered experience must not implement different game rules.
- Reset all episode state, pending commands, timers, and bounded policy memory between runs.

## Starter and Evaluation

The [AI Chessathon starter](https://github.com/advitrocks9/aichessathon-starter) is inspiration for the development loop, not a dependency or the Clawdy rulebook. Its model rules differ from ours: it permits classical agents, does not require a network, and prohibits using a published chess network as the starting point. Its local subprocess harness is not a production security sandbox. If source is reused, retain its MIT attribution and review it independently.

The starter CLI is implemented at `starter/train.ts`; `npm run starter:train` trains on the abstract builder syllabus. The bundled grounded starter is maintained through `scripts/build-starter.ts`. The table below remains the required workflow contract; current implementation and measured evidence are recorded under Current Repository Status.

| Workflow | Required outcome |
| --- | --- |
| Play | A complete match with the unchanged starter checkpoint. |
| Collect | Demonstrations and approved corrections in the versioned example schema. |
| Train | A real new checkpoint and training manifest. |
| Evaluate | A batch comparison against baselines and the previous checkpoint. |
| Replay | Inspectable actions, physical consequences, and failures. |
| Package | A validated data-only entrant artifact and compatibility manifest. |

Provide a legal random policy for smoke testing, a competent safe collector, and a weather-aware baseline. Handwritten reference bots are allowed as disclosed house baselines; they are not examples of learned improvement. Do not weaken opponents to manufacture a result.

Separate practice/training scenarios from held-out evaluation. Vary resource placement, start positions, and weather timing within the validated world. Compare versions on matched scenarios, swap starting sides where applicable, and report sample counts, ties, crashes, invalid actions, and timeouts. Fix evaluation rules and failure handling before comparing checkpoints. A selected replay illustrates a result; it does not replace aggregate evaluation.

If a reviewed match becomes coaching or training material, move its scenario into the development/training set and exclude it from subsequent held-out claims. Repeatedly tuning against a benchmark also makes it a development benchmark. Reserve an untouched final scenario set for the reported comparison, and record the split with each evaluation.

## Sponsor Integration Plan

Intended roles below distinguish historical plans from actual evidence; credit only tools and outputs actually used.

| Technology | Intended role | Visible evidence |
| --- | --- | --- |
| World Labs | Generate the environment used for practice and matches. | Superseded September 18: the owner approved a mesh-first playable ground, so the active terrain is the Blender-authored `public/terrain/sandstone-basin.glb` used identically for rendering and collision. The Marble world pipeline was retired and removed on September 26, 2026 (git history holds the generated-world provenance); the Mint terrain candidate remains in the registry but is not active. |
| Tripo | Generate the champion rover and readable resource or objective objects. | Distinctive bodies and interactive objects; imported visuals use shared gameplay physics. |
| Mint | Generate functional course pieces and assist with assembling playable interactions. | The "Emerald Canopy Rover" GLB was generated via Mint MCP and is loaded as the champion rover model. |
| Convex | Connect coaching data, training-job status, checkpoint metadata, match records, and replay access. | Coach panel lineage strip links approved examples → training job → checkpoint → finished match when `NEXT_PUBLIC_CONVEX_URL` is set. |

Freeze and package generated assets before the demo. Asset generation is not on the match's critical path. Check generated models for scale, pivot, texture cost, licensing, collision alignment, and browser performance. Mint and Tripo have distinct content roles; using both must not multiply unrelated scope.

## Current Repository Status

**Play-first Season 0 shell:** Practice/Match modes, collapse-able Coach panel, path/landmark readability overlays, and scored-match coaching lock are wired in `ArenaScene` / `ArenaWorldView`. Starter CLI trains on the six practice builder scenarios and evaluates on held-out variants. Since September 18 the active ground is the mesh-first Sandstone Basin terrain (Blender-authored local GLB, included — explicit rebuild `blender --background --factory-startup --python scripts/build-arena-terrain.py -- --force`); the earlier generated-world rebuild strategy was retired and removed on September 26, 2026 (git history holds it).

| Area | Current state | Next requirement |
| --- | --- | --- |
| Episode authority | `services/arenaEpisode.ts` owns validated actions, resources, budgets, results, and reset. It supports optional physical motion and deterministic replay. `services/arenaScenarios.ts` now provides the practice/held-out split and `rejectEvaluationExamples` guards it. `ArenaScene` disables coaching on evaluation / Match scenarios. | Add more diverse evaluation scenarios in the UI. |
| Physical controller | `services/arenaPhysics.ts` uses Rapier 0.19.2 with a kinematic rigid body that terrain-follows via downward ray casts, computes pitch/roll from surface normals, blocks on walls via horizontal ray casts, and outputs a full quaternion. Blocked movement triggers a recorded recovery. Course edges pass traversal tests in both directions with zero recoveries. | Further adversarial course coverage and deeper mobile physics testing. This is not wheeled vehicle dynamics. |
| Versioned course | `services/arenaCourse.ts` grounds Course 02 against the included Sandstone Basin terrain GLB (SHA pinned, shared by render and collider via `services/arenaTerrain.ts`). `applyCourseMode` switches Practice vs Match flood/resource layouts on the same world. | Historical workbench round-trip QA passed Sep 26; this does not verify every later course or presentation revision. |
| Baselines and learned policy | `services/arenaPolicy.ts` supports safe, greedy, weather, and `learned` (`PolicyCheckpoint`) strategies. The learned policy runs through `createLearnedPolicy` (checkpoint v3, residual edge-pointer head). Teachers and student share one executor (`services/arenaControllerRules.ts`) — no student-only scaffolding. Current gate (`53f3d95c3d9b`, 158 examples): abstract dual-side trained **35** vs safe **36** with 8/8 legs within 1 and an identical champion-win set (3 = 3); grounded trained **28** vs safe **27**; family **56** vs **68**, every leg above the harness-enforced half-of-safe floor. `services/courseFamily.ts` generates 4 validated layouts; `npm run eval:gate` pins 16 abstract + 8 grounded + 16 family legs with side-swaps in `docs/eval-gate.json` and enforces the claims block from raw match data. Consequence rollouts are physics-aware on grounded boards (`rolloutOutcomeDelta` takes an optional motion adapter; `restoreSnapshot` re-seeds it); edge-only argmax mining is re-enabled on the grounded practice board (phase 3d, cap 6). | Remaining transfer gap to the teacher: −1 grounded / −10 family (safe also gained under the v3 strict-committed + untaxed-wait rules — the student needs better edge-ranking, not a looser economy; measured: fee 0.02 or regen 0.15 break parity). Next levers: raise the grounded argmax cap if new labels keep measuring ≥ +1.0 under physics; deeper adversarial family coverage. |
| Replay and session | `arenaReplay.ts` verifies controller/rules compatibility and state checkpoints. `arenaSession.ts` adds checkpoint selection, review-mode observations, `setCourse` / scored flag, frame-level coaching hooks, and `reviewFrom`/`activeRecording` for external recordings. `arenaCinematic.ts` plans a deterministic storyboard from the recording (establish/flood/collect/bank/recovery/finish) rendered by the review-mode replay-cam — see `docs/SCENES.md`. | Complete a full coaching/training round-trip recording for demo fallback. |
| Tournament | `arenaTournament.ts` builds a seeded single-elimination bracket and runs each match headlessly on isolated physics with its own `ArenaRecording`. The workbench bracket shows rounds, scores, and winners; Watch loads a match into the replay-cam cinematic without disturbing the live run. | Custom entrant fields and formats; bracket persistence. |
| Active application UI | Play-first workbench: Play/Pause/Replay/Coach, Practice↔Match toggle, path ribbons + landmarks, rival silhouette, Coach collapsed by default (locked on Match). **Sep 26 foundation; Sep 30 coaching-first revision:** Help drawer + Next-step chip; champion name/look; Coach specialize chips + post-train focus line; focus fingerprint bars on field cards; non-scoring proximity **contested-ground** cue + passive "rival sighted" beat (`arenaEncounter` gates presentation only — routes and pickups decide the score); house `poach` pacing rival. Boot stages, world-ready veil, mode flash, flood tip. Replay cinematic + tournament bracket vs the house field; opt-in Record clip; share/print on round complete. Convex lineage strip when configured. Fast-forward (1×/2×/4×) + skip-to-next-moment via a deterministic director clone (`matchTimeline.ts`); watchable beats auto-return playback to 1×. Floods render as rising stylized water (`FloodWater` + `arenaFlood.ts`): a shore-conformant shader plane whose waterline is a pure function of sim tick — drains visibly recede — plus a pre-window storm telegraph (`FloodTelegraph`). World-space dramatization layer: sighting ping (incl. contested ground), drain beam, collect burst, match-end confetti (`WorldFX`); per-rover recharge ring / stagger sparks / cargo stack / struggle wobble (`RoverStatus`) and dust kicks + fading sand trails (`RoverFX`); director `BeatTimeline` scrub bar with moment pips + flood spans. | Mobile polish; richer encounter types; Mint-auth distinct rival GLB if regenerating. |
| World loading / visuals | Pinned Blender collider GLB (`/terrain/sandstone-basin.glb`, SHA-256 enforced) with a pinned UV-carrying visual twin for rendering in lite and full modes; collider mesh fallback if the twin fails. Flat route ribbons, low landmarks, warm basin lighting. The Marble splat/HQ assets were retired and removed September 26, 2026. Render-only Kenney base equipment and local Game-icons.net cargo/flood icons added October 10; loaded terrain supports the pinned UV visual twin with fallback to the collider mesh. | Visual pass and low-end device checks when browser scope resumes. |
| Audio | `services/arenaSound.ts` — gesture-gated Web Audio: local Kenney CC0 samples for collect/bank/drain/recovery/bump plus a quiet champion-transit motor loop; flood/finish cues and unavailable samples fall back to synthesized tones. One-shots bounded and deduped; voices stop on mute, pause/review, suspend, and disposal. Presentation only. | Audible mix review and final device visual QA remain unclaimed. |
| Checkpoint format and storage | `policyModel.ts` defines a 36 → 32 → 16 → 8 MLP with Tanh/softmax plus a v3 linear edge-pointer head, validated as `season-0.checkpoint.v3` JSON (v1/v2 metadata-readable, execution-quarantined). `checkpointStorage.ts` handles `localStorage`, JSON import/export, and validation. The weight identity is a deterministic digest, not a cryptographic SHA-256. | Implement a real SHA-256 if the docs must claim it. |
| Training runtime / starter | `policyTrainer.ts` implements supervised cross-entropy backpropagation with momentum SGD plus the v3 edge-softmax term. `starter/train.ts` runs `npm run starter:train` end-to-end on the abstract syllabus (builder-facing simple path). The bundled artifact is regenerated by `scripts/build-starter.ts` on the grounded distillation syllabus — the same pipeline the gate's trained legs use. The shipped starter remains `weightsHash=525eba353d75` — under controller v4 the fresh distill (`53f3d95c3d9b`) banked less on grounded, so `build-starter`'s incumbent guard refused the overwrite; the gate pin tracks the fresh distill, not the artifact. Regen rationale (Sep 2026 audit): the abstract-only starter limit-cycled 770 ticks on `ridge-rn-r1` in grounded play (banked 3); the distilled starter banks 10 on the normal leg and keeps purposeful movement. | Keep the starter artifact re-minted with every training-path version bump — via `scripts/build-starter.ts`, not the abstract-only CLI. |
| Mint, Tripo, Convex integrations | `mintdotgg/mint-threejs-skills` is installed, Mint rover GLB is loaded. **Convex is the system of record:** project `clawdy` on Convex cloud; prod URL on Vercel (`NEXT_PUBLIC_CONVEX_URL`). `convex/sync.ts` is the only sync surface — typed payload validators, LWW reject + server-clock ordering, tombstone deletes, write-side caps; the client (`services/syncEngine.ts` + zustand `arenaStore`) keeps localStorage as a write-behind cache and parks offline writes in a persisted outbox with a status chip. Coach lineage strip; GitHub/Convex Auth with signed-out practice guest owners, server-derived league identity and stored replay blobs (separate league functions). With Convex unset everything stays local + JSON export. | Verify authenticated production publish/challenge/Forge journeys and ruleset deployment; do not infer current deployment from code. |

### Implemented Reference Contract

The simulation uses `season-0.reference.3`; the checkpoint artifact uses `season-0.checkpoint.v3`. Neither is a frozen competition release. It uses 50 ms ticks and a decision every five ticks. Current course/world identity and spatial layout are defined in `services/arenaCourse.ts` (sandstone-basin-course-2). Match duration/layout variants come from the active scenario; this asset pass changes neither. Flooding applies a route-speed penalty; water overlay is presentation, not a fluid simulation.

`ArenaRunner` accepts an `ArenaScenario`, fixed safe/greedy/weather baseline selections, a house-only `poach` pacing rival for live matches (steered by a director hint to the champion's destination; never an evaluation or tournament entrant), or a `learned` strategy backed by a `PolicyCheckpoint`, plus an optional `ArenaMotion` adapter. The main page always supplies `ArenaPhysics`; the route-only path remains for isolated tests, not as another playable mode. Nominal route progress proposes a target along a grounded polyline. The kinematic rigid body terrain-follows via downward ray casts, computes pitch/roll from surface normals, and blocks on walls via horizontal ray casts. Actual Rapier-resolved position and grounding determine whether progress and arrival commit. Forty blocked ticks trigger an observable recovery to the last station and mark the edge unavailable for that entrant. Rover bodies collide with the static environment but deliberately do not block one another; resource contention remains authoritative in the episode.

The learned policy is a 2-layer MLP: 36 normalized observation features, hidden layers of 32 and 16 with Tanh, and an 8-class action head with softmax. Inference selects the available action whose class has the highest logit; for move classes, checkpoint v3 ranks the same-class candidate roads with a linear edge-pointer head applied as a residual over the shared executor heuristic (zero-init ⇒ exact legacy ordering). Training is supervised cross-entropy on approved `ArenaTrainingExample` tuples with momentum SGD, plus the edge-head cross-entropy term when a move label carries an `edgeId`; it writes a new `PolicyCheckpoint` with a parent reference, training summary, and a deterministic weight digest. Checkpoints are validated for shape, finite values, and schema version before use. `ArenaSession` loads the checkpoint into the runner, and the UI persists checkpoints/examples in `localStorage` with JSON import/export.

`advanceTicks()` and `advanceMicroseconds()` drive the same authority. The latter can bound work per pump without discarding accumulated time. The application session processes at most three ticks per display pump (smooth catch-up; debt carries forward), pauses local practice when the page is hidden, and disallows policy changes after starting. Camera and replay controls never steer an agent. `observe()`, `snapshot()`, and `recording()` return detached authority data; reset clears episode and timing state. React HUD subscribers are notified on scorebug-relevant changes (and at decision cadence), while the canvas reads `liveEpisode()` each frame.

On each decision boundary, every entrant observes the same pre-step state. Requests resolve in a seeded, rotating entrant order, independent of request-array order. Invalid actions are rejected without applying their effect. Invalid envelopes or oversized request batches throw before advancing. This is a trusted in-process runner, not an uploaded-code sandbox or CPU inference-deadline service.

Recordings include controller and rule versions. Physical replay requires a matching controller built from the same collider data. The replay export contains the full scenario for the owner/evaluator; do not give it to a competitor as its observation. UI review reads recorded checkpoints and does not advance the live world.

Course 02 is authored public practice. The synthetic fixtures remain unit-test inputs. Neither is a held-out learning result. Numerical rules, paths, controller behavior, world assets, and checkpoint schema must be versioned when they change.

### Verification Snapshot

- `npm test` — 77 project test files / 729 tests passed (includes `championIdentity`, `arenaEncounter`, coaching focus vectors, the Convex `sync.test.ts` suite via convex-test, v3 edge-head pins, proportional-speed ride + pre-v3 controller rejection, stagger/wait-regen/strict-committed rules-v3 contract, browser few-shot train stability, the rollout-physics restore-fidelity pins, decision-caption/live-call, steal-highlight storyboards, and the engagement-progress return-visit stamp).
- `npm run eval:gate` — green against pin `53f3d95c3d9b` (158-example distill, physics-aware grounded labels): 16/16 abstract + 8/8 grounded + 16/16 family legs reproduce the pin, hard floors hold, the claims block passes (8/8 abstract parity, identical 3-leg win set, 12/12 physics legs at or above the half-of-safe floor), frames 24/24.
- `npm run lint` / `npx tsc --noEmit` / `npm run build` expected green on the intended `main` commit; re-run before submission.
- `npm run starter:train` runs end-to-end and exports `starter/champion-checkpoint.json`; measured under reference.3: **+21 banked, 4/4 held-out wins** over the untrained base (56 vs 0 abstract practice). Note it writes the abstract-only artifact to the bundled path — restore the shipped starter with `npx tsx scripts/build-starter.ts --force` afterward.
- Live exhibition: [https://clawdy.trustfall.xyz/](https://clawdy.trustfall.xyz/) with Convex prod URL when env is set. Note the hosted deployment is the last verified deployed state; the September 30 coaching-first rework below is verified on the local build, not yet redeployed or browser-QA'd end-to-end.
- Actual-collider tests traverse all 26 connections in both directions without recovery, complete practice and match rounds with both entrants banking resources, exercise the weather policy's spend, and reproduce the physical recording with a matching controller.
- Terrain tests pin the Sandstone GLB SHA-256 and size, verify every route sample is grounded on the collider with traversable normals, check bottom-cap winding, exercise loader abort/hash/size/cancellation paths with deduplicated disposal, and validate flat route-ribbon geometry.
- Encoding/training tests verify the 36-dimensional vector, MLP forward pass, edge-feature encoding, checkpoint validation, cross-entropy training, and the `proposeCorrection` coaching engine.
- Sep 30 coaching-first rework: controls precede the arena; Practice replay corrections draft from the recorded pre-decision observation/accepted action with explicit approve-then-train; `practiceComparison.ts` captures parent/child runs on the same practice scenario and rival (isolated live controller/physics) and `LessonComparison`/`PracticeGhost` present them read-only. Proximity cues are non-scoring; keyword guidance is secondary and limited; pickup/full-cargo return remain shared-controller rules. Arena graph, flood behavior, model architecture, rule/schema versions, trainer settings, and the eval pin are unchanged. Verified locally: focused tests, typecheck, lint, and production build green; full suite not rerun post-revision and end-to-end browser QA deferred at owner request (3D route selection, ghost comparison, final layout not fully browser-verified).
- Oct 2 coach-loop responsiveness and legibility pass, driven by playtest feedback that the build "doesn't feel performant or make sense." Three main-thread stalls moved off the render thread into `services/trainingWorker.ts` — 60-epoch training, both practice comparison matches, and the match-start beat forecast (previously a full headless 1200-tick clone hidden behind a `setTimeout`). The worker rebuilds its own Rapier world from the pinned, hash-verified terrain GLB and caches it across jobs, so repeat training is warm. Arena rules, trainer settings, course graph, and the eval pin are unchanged — `npm run eval:gate` still reproduces the pin byte-for-byte, which is what proves worker output is bit-identical to the main-thread path.
- Oct 2 legibility: the learning is now visible rather than implied. `services/behaviourDelta.ts` reduces the two recorded decision traces into "What your brain changed" (decisions moved, action-class shifts, rejection delta) plus a route-swap list, so the lesson is legible instead of a `loss 0.1841` line. Six unit tests cover it, including the case where escaping stuck moments is the entire lesson.
- Oct 2 mid-race verb: a 60-second round previously asked the player only to watch. "Call the next route" now appears once per unranked Clash at a junction. Call **steers this race** via a sticky destination preference for the rest of the unranked run and still queues an approved Train lesson. Scored Prove (Match) stays locked — nothing you call can touch a scored result. Verified in-browser end to end (funnel `example.draft detail=live-call`, example persisted to `clawdy_examples_v1` with a complete observation).
- Oct 2 onboarding and input fixes: the Play/Replay/Coach rail no longer disappears below 1050px (it tightens and wraps, and stacks under the hero copy on phones); pickable coach routes gained a faint underlay because the hit mesh was invisible and touch has no hover cursor to discover it; per-frame `Vector3`/`Color` allocations in `RoverFX` were pooled (the trail's two clones remain — they are history and rate-limited to ~0.28 m of travel, not per frame).
- Oct 2 browser QA closed the mechanical part of the Sep 30 gap: Chromium run through boot → Play → mid-race call → saved example, with the worker chunk confirmed loading and the tab continuing to render through the payoff moment. `behaviourDelta`, `liveCall`, and the worker protocol are unit-tested; the route-ribbon 3D selection and ghost comparison remain visually unverified, and the live-call prompt has not been judged by a human for feel.
- Oct 7 share-funnel instrumentation (validation-ladder audit, rung 1–2 plumbing): the funnel log now captures `share.open` / `share.open-fail` (inbound `?replay=` loads, with failure reasons), `share.result` / `share.card` (end-of-run artifacts — the finished card offers **Share result**, a pasteable outcome line, on every run including Prove; local runs correctly copy text rather than imply a replay URL exists, while published matches get copyable replay links in the ladder drawer), `share.copy` (ladder replay-link copies), and `session.return` (a boot ≥20h after a completed run — a bounce never counts). The human experiment this instrumentation feeds is specified with pre-agreed YES/NO/UNCLEAR thresholds in [docs/RUNG1_EXPERIMENT.md](RUNG1_EXPERIMENT.md); no presentation surface was added for it.
- Oct 7 Clash-first identity stack merged to `main` as three stacked PRs (#13 → #14 → #15): Call steers the unranked run and queues a Train lesson (Prove stays locked); mid-run decision captions gained a `steal` reason bucket sourced from recorded bump events and Raider steal windows; player doors collapsed to **Clash vs Prove only** (Tutor/Rush stay internal names); the first Skirmish minute telegraphs the chassis perk before Forge; and the Raider full-load steal shows a storyboard PIP with an optional fal clip upgrade (presentation only — score untouched; `docs/SCENES.md` §Steal-highlight spike). Each commit was made lint/typecheck-clean before merge — the CI gate runs lint → test → eval:gate → build and only triggers on PRs targeting `main`, so per-commit verification happened locally in worktrees. Merged head green: lint 0 errors, 76 files / 724 tests, eval:gate reproduces pin `53f3d95c3d9b`, build clean.
- Encounter tests cover proximity gating (clash band, sighted band, cooldowns, per-match cap) and fingerprint lines from approved examples. The clash distance (6.5 m) is sized to the course's lane spacing — lanes run ~6 m apart and controller rules drag cargo carriers home through barren ground, so literal contact is nearly unreachable; the beat is a non-scoring contested-stretch cue, and a passive "rival sighted" tier covers the outer ring without pausing. Score comes only from actual route/pickup/bank behavior.
- Cinematic tests verify the storyboard partitions every recording into contiguous shots, emits event shots only for recorded facts (flood, collect/bank, finish), and stays deterministic.
- Tournament tests verify seeded bracket shape and determinism, headless match completion with recordings, round progression, draw tiebreaks, and rejection of unresolved matches; session tests cover `reviewFrom` loading an external recording and returning to the prior phase.
- The server-rendered entrypoint test verifies the loading shell (Play → Replay → Coach), Help control, and training-status disclosure without wallet onboarding.
- Remaining warnings: Rapier's upstream initialization deprecation and Vitest's future config-loader warning. No security or verification controls were disabled.
- Production presentation-device QA and the recorded two-minute walkthrough remain open on [SUBMISSION_CHECKLIST.md](SUBMISSION_CHECKLIST.md).
- Oct 10 asset pass: local Kenney CC0 samples/base equipment and Game-icons.net cargo/flood icons landed without changing terrain, physics, rules, policy/training or evaluation pins. Focused audio/UI/asset tests passed; the final recentering fix passed 17 decor/imported-asset tests, TypeScript, and targeted ESLint. An earlier desktop smoke preceded the final anchoring fix; final verification was code-only at the owner's request — no full suite, deployment, mobile QA, audible mix review, or final browser check is claimed. Deferred ideas and current status are tracked in the [ROADMAP.md](ROADMAP.md) status ledger.

### Remaining Foundation and Retirement Work

- ~~Verify the actual terrain view, rover visibility, camera framing, replay-cam cinematic behavior, tournament bracket/watch flow, loading/retry, controls, and layout once browser testing is approved.~~ Done Sep 26: full-workbench browser QA passed (boot → Play → review → coach → train → bracket → offline readout → quarantine → Match lock → Help a11y).
- Add more diverse held-out scenarios (adversarial weather timing, swapped start positions, additional resource layouts) and regression reporting.
- ~~Verify the `ArenaScene` held-out guard works in a browser once visual testing is approved.~~ Done Sep 26: Match mode shows the "Coaching locked." chip and disables the Coach button.
- September 26, 2026 retirement pass: verified the wallet-era code was already gone — `CloudScene`, the old physics hook, wallet configuration, queue modules, legacy `AgentProtocol`, API routes, and contract/indexer tooling no longer exist on disk, and CI carries no chain settings. Removed what actually remained: the Marble pipeline (`services/marbleWorld.ts` + its test, the generate/rebuild scripts, tracked `public/marble/` assets, `docs/MARBLE_STARTER_KIT.md`, the Marble env block in `.env.example`), the legacy 0g/WalletConnect env examples, `services/logger.ts`, the unused `@react-three/rapier` dependency, and the foundry `.gitignore` block. `services/arenaTransport.ts` is kept deliberately as the documented future `decision → ack → action_result` transport seam (see `docs/INSPIRATION.md`). No external service was shut down.
- The old collider component and procedural-world assumptions remain only in the retired scene; the active course uses shared extraction and Rapier queries.

## Consolidation Policy

There is one product and one execution path. Do not maintain a parallel legacy game, chain-specific variant, or new prototype disconnected from the real runtime.

### Keep or Rebuild

- World rendering and validated asset loading.
- A minimal vehicle body and dependable controller.
- Weather with measurable traversal consequences.
- Resources and energy as bounded game mechanics.
- Observations, actions, outcomes, and readable spatial feedback.
- One state model shared across practice, training records, matches, and replay.

### Retire from Active Code and Configuration

- Wallet onboarding, chain switching, session permissions, and chain providers.
- Auctions, vehicle leases, ability minting, financial treasury roles, and the earn-pay-earn story.
- Onchain persistence, transaction dashboards, contract deployment requirements, and indexer setup.
- Human vehicle queues, practice slots while waiting, and human-driving-first onboarding.
- Parallel procedural/spherical game modes and disconnected spectacle systems.
- Legacy sponsor copy, environment examples, CI variables, deployment helpers, and API routes that only support the retired product.

Audit imports, callers, tests, scripts, and deployment configuration when retiring a subsystem. Preserve security controls and disclose any external service shutdown separately. Unused legacy tests can be retired with their owning functionality; do not weaken tests or protections to hide failures. This docs update authorizes the direction, not a claim that these code removals have occurred.

## Ordered Implementation Milestones

### 1. Establish One Playable Simulation

Simplify the active scene, reproduce the foundation failures, align the generated world and collider, and separate simulation time from rendering. Remove the retired product from the active onboarding and gameplay path as its dependencies are disentangled. Author a rich route graph (12+ nodes, 25+ edges, multiple resources, multiple flood zones) embedded in the generated world's terrain.

**Acceptance:** a baseline rover can spawn, traverse multiple routes, collect from multiple resource nodes, bank, experience flooding and terrain effects, finish, and reset without a wallet or manual rescue. The arena has enough spatial variety that two routes to the same destination present genuinely different tradeoffs. Changing camera or display frame rate does not change the intended rules. A diagnostic plain scene may isolate bugs but must not become a second product.

### 2. Freeze the Episode and Policy Contract

Implement structured observations, legal actions, bounded decision cadence, common navigation/controller behavior, scoring, termination, and run records. Establish the reference baselines and replay. The observation encoder and action vocabulary must accommodate the richer arena — multiple resource targets, multiple flood zones, and energy budgeting — not just a single binary flood flag.

**Acceptance:** a full autonomous round runs with no human intervention; invalid actions and timeouts have explicit, tested outcomes; repeated evaluations use the same versioned rules. A trained checkpoint visibly outperforms an untrained one on held-out scenarios with different resource layouts and flood schedules.

### 3. Prove a Real Learning Update

Choose and benchmark the small policy architecture and training runtime. Start with a reviewed correction to a multi-factor decision (route choice under flooding + energy + rival contention). Train, export, validate, and load a new checkpoint. Evaluate it against its parent on held-out scenarios with varied resource placement, flood timing, and rival behavior.

**Acceptance:** weights genuinely change, a manifest identifies the training inputs, and the new checkpoint produces observable behavior under frozen inference. The improvement must be non-trivial — the trained policy should handle scenarios the untrained policy fails on, not just memorize a single flood flag. Report measured results even if performance regresses. Do not replace a failed learning experiment with a hidden rule edit.

### 4. Connect Coaching and Review

Build the practice/replay selection, conversational correction proposal, approval flow, training status, checkpoint selection, and comparison interface. Route accepted examples and artifacts through the same schemas used by builders.

**Acceptance:** a user can complete watch → coach → approve → train → compete → replay without developer console intervention. The UI distinguishes instructions, pending examples, completed training, and evaluated checkpoints.

### 5. Integrate Content and Persistence

Add the focused Mint and Tripo assets, consolidate the World Labs world, and connect Convex records and access controls. Do not let content replacement alter collider fairness or introduce per-frame database writes.

**Acceptance:** sponsor use is visible and attributable; a correction, checkpoint, and match result can be traced together; private training records are not exposed to other entrants.

### 6. Package the Starter and Demo

Deliver a minimal working starter and data-only export path using the same policy contract. Prepare the two-minute demo, a labeled fallback recording, release verification, and accurate submission copy.

**Acceptance:** the unchanged starter completes a round; an exported checkpoint reloads with equivalent behavior in the supported runtime; the full demo path and reset work on the presentation device.

Milestones are dependencies, not promises about elapsed time. If scope must shrink, reduce asset polish, peripheral UI, or the number of held-out scenarios — not the richness of the arena graph. A trivial arena with a working training loop is not a success condition. Do not drop the real training step or revert to the old wallet/arena thesis and call it this product.

## Release Gates and Claim Boundaries

Use [SUBMISSION_CHECKLIST.md](SUBMISSION_CHECKLIST.md) as the execution checklist and [DEMO_SCRIPT.md](DEMO_SCRIPT.md) for presentation.

A credible hackathon build must demonstrate a playable autonomous episode, a reviewed coaching correction, a genuine checkpoint update, hands-off evaluation on held-out scenarios, and inspectable evidence. Live training is preferred only if reliable; prerecorded training or prepared checkpoints must be clearly labeled and traceable to real runs.

Do not claim that:

- deterministic rules or prompts are fine-tuned models;
- one replay proves generalization or superiority;
- an authored route graph is automatic spatial understanding;
- the browser or local subprocess harness provides tournament-grade isolation;
- all sponsor integrations are complete because their roles are documented;
- documentation changes have fixed playability or shipped the league.

## Documentation Map

- [README](../README.md): product introduction, current status, and existing development commands.
- [AGENT.md](../AGENT.md): implementation instructions and target agent contract.
- [COMPATIBILITY.md](COMPATIBILITY.md): versioned rules, schemas, worlds, checkpoints, and migration discipline.
- [DEPLOY.md](DEPLOY.md): release and configuration gates, not a legacy chain deployment recipe.
- [DEMO_SCRIPT.md](DEMO_SCRIPT.md): two-minute evidence-first presentation.
- [SUBMISSION_CHECKLIST.md](SUBMISSION_CHECKLIST.md): unchecked release criteria until verified.
- [OPPORTUNITIES.md](OPPORTUNITIES.md): active external-opportunity portfolio, deadline sequencing, reuse rules, and post-mortem intake.
- [AI_BUILDER_HACKATHON.md](AI_BUILDER_HACKATHON.md): Victoria VR AI Builder Hackathon 2026 — archived submission packet and evidence record; no win or placement.
- [TRIPOTHON.md](TRIPOTHON.md): Tripothon S1 (Tripo3D) — closed and archived; kept for track-claim and tool-use provenance.
- [eval-holdout.json](eval-holdout.json): held-out evaluation results (safe collector vs trained champion).

Retired document paths contain pointers, not competing plans. Update this document when a product decision changes; update the status and evidence in the supporting docs when implementation changes.
