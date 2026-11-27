# Clawdy — Season 0 Release Checklist

The [canonical plan](HACKATHON.md) defines the accepted direction. The following checklist records verified implementation evidence. Items are checked only when supported by the current code, tests, or a documented manual run.

> Event-status note (Nov 27, 2026): the Victoria VR judging window is closed and Clawdy did not win or place. Event-specific submission obligations below are historical evidence, not live blockers. Current external-opportunity sequencing is in [OPPORTUNITIES.md](OPPORTUNITIES.md).

## One Playable Autonomous Episode
- [x] Generated world loads with a server-rendered loading/failure state (`ArenaScene` boot shell).
- [x] Collider, navigation graph, spawn, boundaries, and recovery agree on coordinates and scale (unit tests traverse every edge).
- [x] A baseline completes movement, collection, banking, round termination, and reset without manual rescue.
- [x] Flooding and the one supported intervention change traversal costs in the episode authority.
- [x] Gameplay uses simulation time rather than state-publication count or display frame rate.
- [x] Practice, evaluation, and presentation share the same versioned rules and simulation.
- [x] The primary path has no wallet, auction, vehicle lease, queue, or retired financial-role dependency.
- [x] Browser rendering of the splat, rover visibility, camera, and responsive layout have been verified with agent-browser on desktop and mobile viewports. The main UI is responsive and the simulation advances.

## Real Coaching and Learning
- [x] Practice/replay exposes the recorded situation and action to correct ("Coach this frame (Tick T)" UI).
- [x] Natural language guidance and quick tactical rules propose structured examples (`proposeCorrection`).
- [x] The user can approve or reject examples before training in the studio queue.
- [x] A real training run changes supported policy parameters and produces a new checkpoint via momentum SGD backpropagation.
- [x] Parent and new digests, architecture/schema versions, approved data, training seed, and configuration are recorded.
- [x] The UI distinguishes a live instruction, proposed correction, approved data, trained checkpoint, and evaluated result.
- [x] The trained checkpoint reloads and runs through the same controller as the baseline (`createLearnedPolicy`).
- [x] The default builder starter demonstrates a measurable improvement over the base checkpoint on a held-out scenario.
- [x] Held-out evaluation is split and matched in `services/arenaScenarios.ts`; `rejectEvaluationExamples` guards the training pipeline and `ArenaScene` disables coaching/training on evaluation scenarios.

## Match and Evaluation Integrity
- [x] Rules, world, collider, route graph, runtime, and entrant versions are pinned.
- [x] Observation filtering and action validation enforce the same rules for every entrant.
- [x] Invalid, stale, unaffordable, malformed, and late actions have tested handling.
- [x] Artifact loading rejects unsupported formats, versions, shapes, sizes, non-finite values, and executable content (`validateCheckpoint`).
- [x] Episode state and any bounded policy memory reset between matches.
- [ ] Weights are frozen and human controls/external inference are unavailable during scored matches (UI enforces policy lock after start; scored-match isolation not yet demonstrated).
- [x] Training and held-out scenarios are separated in the starter registry; the entrant cannot read hidden evaluation seeds.
- [ ] Version comparisons use matched scenarios and swapped starting positions where applicable.
- [x] Evaluation shows sample count, scoring, ties, crashes, timeouts, invalid actions, and loss summary.
- [x] Replays contain actual accepted actions and state snapshots, not reconstructed fictional decisions.
- [x] Local/browser exhibition results are not represented as production-secure ranked competition.
- [x] League matches are server-authoritative: `leagueRun:challenge` re-plays both stored brains on a fresh hidden seed, re-simulates the recordings, and writes replay+ratings in one internal mutation; the client only supplies brain ids.
- [x] League authz negatives are covered by `convex/__tests__/league.test.ts` (cannot challenge with another account's brain, replays are append-only, share slugs cannot collide).
- [ ] A human-driven two-account challenge has completed on prod and its `?replay=<shareId>` link reloads in the workbench (backend verified in tests; awaiting two signed-in GitHub sessions).

## Starter and Ownership
- [x] The unchanged starter checkpoint loads and runs in the supported environment.
- [x] Safe-collector, greedy, and weather-aware reference baselines are available and labeled.
- [x] Builder and application training paths export the same validated entrant format (`season-0.checkpoint.v3`).
- [x] Standalone builder trainer (`starter/train.ts` via `npm run starter:train`) is documented and runs end-to-end.
- [x] Builder starter reliably completes a round and improves over the base checkpoint on the default scenario (`Baseline Banked: 0` → `Trained Banked: 4`).
- [x] Checkpoint artifacts reload with equivalent behavior in the supported runtime.
- [x] Browser `localStorage` persists checkpoints and examples; JSON import/export is supported.
- [x] Any reused third-party source retains required attribution.

## Technology Contributions
- [x] Playable world provenance is documented: the active Sandstone Basin terrain GLB is SHA-256-pinned in `services/arenaCourse.ts`; the earlier World Labs Marble assets (`arena.spz` / `collider.glb`) were retired September 26, 2026 and remain in git history.
- [x] Rapier 3D 0.19.2 physics integration with deterministic queries.
- [ ] Tripo-generated assets are integrated and performance-tested.
- [x] Mint-created content or assembly work has a functional, visible contribution (champion rover GLB generated via Mint MCP and loaded in `ArenaWorldView`).
- [x] PBRgen (AIxPOLY) material maps are integrated and browser-verified (Nov 11): one prompt → seamless albedo/normal/roughness set, exported at 2K and recompressed to 1024 px JPEG, applied to **generated terrain only** in `components/environment/terrainPbr.ts`. The shader response is driven by certified fields — per-vertex slope (dust on flats, bare on faces) and the flood footprint's own waterline (a ±1.4 m wet band that hugs the shoreline, and never appears on a course with no flood). Verified on `localhost:3001` across three palettes (basalt canyon, copper flood flat, gypsum basin) with the receipt unchanged at `23/23 · 38/38`; the authored GLB keeps its own procedural detail textures. Provenance and prompt in `public/assets/asset-credits.json`.
- [x] Convex connects approved examples, training status, checkpoint metadata, and match/replay records.
- [x] Submission claims name only verified integrations and distinguish pre-existing from new work.

## Consolidation and Release Verification
- [x] Retired UI, runtime integrations, imports, and dependencies are removed from the active path.
- [x] Legacy API routes, contract/indexer tooling, and environment examples are reconciled with the new architecture.
- [x] Secrets remain server-side; no secret is copied into a public environment variable or model artifact.
- [x] Security controls remain intact; no check is disabled to hide a migration failure.
- [x] `npm run lint`, `npm test`, and `npm run build` run successfully on the intended commit, with relevant new tests added.
- [x] `npm run starter:train` runs and exports a checkpoint.
- [ ] Production preview is verified on the presentation device (asset loading, stable renderer, controls, camera, resize, console errors, reset, coaching, checkpoint selection, replay, and training).
- [x] The [release guide](DEPLOY.md), [README](../README.md), and [release checklist](SUBMISSION_CHECKLIST.md) have been updated to match current code and verified limitations.

## Demo and Submission
- [x] Practice / Match modes and scored coaching lock are reachable in the web UI.
- [x] Live app URL documented: [https://clawdy.trustfall.xyz/](https://clawdy.trustfall.xyz/) (commit on `main`; confirm SHA at submit time).
- [ ] The full [two-minute demo](DEMO_SCRIPT.md) works through one reliable interaction path on the presentation device.
- [ ] A real fallback recording and its checkpoint/training evidence are saved.
- [ ] Prepared checkpoints, recorded training, and replayed matches are explicitly labeled.
- [ ] Submitted commit SHA, starter artifact, evaluation evidence, and demo link are filled in the organizer form.
- [x] Organizer approval for repository reuse is reflected in the pre-existing/new-work disclosure.
- [x] Tripothon S1 window closed Oct 5, 2026 (archived plan: [TRIPOTHON.md](TRIPOTHON.md)). The World Labs tool-track re-check was an open item on that closed event; it does not carry into [AI_BUILDER_HACKATHON.md](AI_BUILDER_HACKATHON.md), which has no tool-track requirement.
- [x] Plain-language surfaces landed (Nov 10): Describe this Clash (`/api/arena-intent` → sanitized `CustomClashSpec`, practice-split only), free-text coaching fallback (`/api/coach-intent` → `resolveCoachIntent` against recorded legality), Describe a doctrine (`/api/doctrine` → `expandDoctrine`, consequence-measured drafts), Forge descriptor, LLM race caster (Track D, in flight). All server-key gated with deterministic fallbacks; browser verification on prod still owed (Track E).
- [x] AI Builder Hackathon 2026 Tracks F–I (prompt-to-world, certified): `services/arenaWorldgen.ts` heightfield + playability certificate, `/api/world-intent` + `loadGeneratedCourse` wiring, forge front door + 3-step on-ramp, receipts strip. Plan and file ownership in [AI_BUILDER_HACKATHON.md](AI_BUILDER_HACKATHON.md). The claim unlocked on Nov 11: the certificate has rendered on prod in a browser, twice, so the README and the write-up now state it.
- [ ] **Step zero, partially cleared:** the world translator is confirmed answering on the **LLM path** in production (no `WORLD_INTENT_*` var exists; the route falls back to the `COACH_INTENT_*` chain and produced a spec that no preset could have produced). Still unproven on prod, in a browser: the doctrine surface and the free-text coaching fallback. `DOCTRINE_API_KEY` and a dedicated caster key are absent from the Vercel project; those two surfaces run on their deterministic fallbacks there.
- [x] AI Builder Hackathon 2026 packet: demo video cut and delivered (`~/Downloads/clawdy-walkthrough-v2.mp4`, 1:34, narrated + captioned, `.srt` alongside), written description and focus category drafted as paste-ready answers in [AI_BUILDER_HACKATHON.md](AI_BUILDER_HACKATHON.md) ("Form answers, ready to paste"), submission channel confirmed (`https://forms.cloud.microsoft/e/XJx86qYjcn`).
- [x] **Repo + demo now carry the headline feature.** `gh auth status` showed a third account — `thisyearnofear` — and it is the active one; the earlier 403 was git falling back to an SSH identity (`denied to sneldao`). Pushing with `git -c credential.helper= -c credential.helper='!gh auth git-credential' push origin main` moved `main` from `f209546` to `d652c9f`, Vercel auto-deployed to Production (Ready in 2m), and prompt-to-world was re-verified on prod in a browser at 11:12 UTC: `world generated "Copper Flooded Salt Flat" · 23/23 stations grounded · 38/38 routes cleared` in 18 s, race + flood + `Call the next route` all live, no console errors.
- [x] **The URL blocker is cleared.** `clawdy-walkthrough-v2.mp4` is uploaded to YouTube as **unlisted** — https://www.youtube.com/watch?v=6l23ZGSOfzg — driven through the browser between 14:36 and 14:43 UTC. First attempt from `~/Downloads` failed with "File unreadable" (macOS will not let the browser read that folder); staging the file under `/tmp` and setting the hidden `input[type=file]` directly worked. Title, description, Made-for-Kids = no, copyright check = no issues, visibility = Unlisted, "All changes saved", and the watch page renders for anyone with the link.
- [x] **The film shows the material.** The material pass landed after the race acts were recorded, so the reveal act alone was re-shot and spliced at identical duration (16.500 s) — `clawdy-walkthrough-v2.mp4`, 1:34.90, narration and captions unmoved. A full re-shoot of the race acts was tried at 14:05 and abandoned: the translator upstream 502'd, the forge refused and fell back to the authored basin, and the take filmed the wrong world. The fallback did exactly its job; the footage was worthless. Segments 5–8 therefore still show pre-material ground, stated plainly in [RECORDING_SCRIPT.md](RECORDING_SCRIPT.md).
- [x] **Push gotcha, recurring:** the active `gh` account drifts on its own. It flipped to `udirobert` at 11:25 UTC and to `sneldao` at ~13:38 UTC — in the second case `gh auth status` reported `thisyearnofear` as active, and the very next push 403'd `denied to sneldao` with a third account marked active when re-checked. Do not treat one check as authorisation for the whole session: read the `Active account: true` line (not the first block), `gh auth switch --user thisyearnofear`, and push in the same breath. `git -c credential.helper= -c credential.helper='!gh auth git-credential' push origin main` at 13:41 UTC moved `main` from `6b9e32e` to `7cc61bc`.
- [x] **SUBMITTED — 14:48:44 UTC, Nov 11 2026, 41 minutes inside the deadline.** All 16 questions across the 5 pages answered from the paste-ready block in [AI_BUILDER_HACKATHON.md](AI_BUILDER_HACKATHON.md), the four confirmations ticked, and the form's own page returned "Your response was submitted." The URLs sent were the repo, `https://clawdy.trustfall.xyz`, and the unlisted video; the commit quoted was `abcc913d4669e74a2c39624dce4d49f77bdb1f02`. Team name and lead email were typed into the form and are **deliberately not recorded here** — this repository is public.
- [x] **Push moratorium closed.** It was in force from 14:48 UTC until judging ended so `origin/main` stayed at the SHA quoted in the form; the answer told the organisers "the last code commit is `7cc61bc` and everything on main after it is documentation". Winners have now been announced, so the moratorium is historical rather than a live restriction.
- [x] **Kept alive through judging (T&Cs require it):** the public repo, the hosted demo and the video link were required to stay reachable through the judging window, which closed with the Nov 25 winner announcement. Locally the working tree was cleaned to free space — `.next/` and `node_modules/` are gone (restore with `npm ci` before running anything), and the whole `/tmp/pw` capture scratch is deleted: harness scripts, both source takes, the assembled cut and the narration audio. Nothing about the film survives except `~/Downloads/clawdy-walkthrough-v2.mp4`, the `.srt`, and the unlisted YouTube copy. The cut list and the beat table in [RECORDING_SCRIPT.md](RECORDING_SCRIPT.md) are the only surviving recipe, so a re-cut after Nov 14 means re-recording, not re-cutting.
- [x] **Victoria VR outcome recorded (Nov 27):** Clawdy did not win or place. Winner details are pending from the owner; the comparative post-mortem intake is in [OPPORTUNITIES.md](OPPORTUNITIES.md#victoria-vr-ai-builder-hackathon-archive).
