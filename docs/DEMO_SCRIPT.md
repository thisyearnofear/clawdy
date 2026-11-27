# Clawdy — Two-Minute Learning Demo

**Target script for the shipped Season 0 build** ([plan](HACKATHON.md), [roadmap](ROADMAP.md)). Only present steps that are implemented. Live: [https://clawdy.trustfall.xyz/](https://clawdy.trustfall.xyz/).

## One-Sentence Pitch

Clawdy lets you coach and train an autonomous competitor in a physical world, then watch it use what it learned when you can no longer intervene — including when two specialized rovers contest the same ground.

Track: present as a **playable training league** first. Current external-opportunity framing lives in [OPPORTUNITIES.md](OPPORTUNITIES.md). The Victoria VR video framing in [AI_BUILDER_HACKATHON.md](AI_BUILDER_HACKATHON.md) and the prior [TRIPOTHON.md](TRIPOTHON.md) framing are archived records, not live event instructions.

## Presentation Sequence

**Nov 10 update — Tracks F–I: the front door is now a forge.** The submission
video opens on the world prompt, not a Play button. Five shots, recorded on
prod after the smoke matrix (mirrors the shot list in
[AI_BUILDER_HACKATHON.md](AI_BUILDER_HACKATHON.md)):

| Time | Show | Say |
| --- | --- | --- |
| 0:00–0:20 | Cold open on the blank prompt field over the live world. Type **"a flooded salt flat under a copper sky"** → the world assembles and repaints. The receipts strip reads `world generated "Flooded Copper Salt Flat" · 23/23 stations grounded · 38/38 routes cleared` — measured from that exact prompt, not a target. | "A sentence becomes terrain — and the scene is proved playable by the simulator before it is ever shown to me. If it can't be proved, it isn't shipped." |
| 0:20–0:50 | **Play.** Two autonomous rovers race the *new* terrain; caster line fires over a recorded fact. Flood hits on schedule. | "The caster only ever rewords what the simulation recorded — it can't invent a thing that didn't happen." |
| 0:50–1:30 | Finish → **Replay** → **Describe a doctrine**: "hug the low road but panic in floods" → **Draft lessons** (each names a real recorded tick and its measured delta). Approve → **Train**. The lesson card leads with what the brain actually changed. | "A paragraph becomes lessons at moments that actually happened — each one measured, not promised. I choose what it learns." |
| 1:30–2:00 | **Prove.** Coaching goes dark, held-out board, score delta against the untrained baseline. | "Weights are frozen. Different floods and cores. I cannot help it." |
| 2:00–2:30 | **"A scuttling hauler"** → Forge generates the chassis body, and it drives out onto the world from shot 1. End card: three sentences, three artifacts, every one certified. | "Prompt-to-world, working logic, and generated 3D assets — in one product." |

**Quarantine note — status Nov 11, 01:45 UTC:** the certificate renders in a
browser with real numbers, verified twice on the local build (the two prompts
above, plus the rover racing the generated ground and the flood firing on it).
**Remaining gate: the same receipt on `clawdy.trustfall.xyz`.** Record the video
on prod only after that check passes; if prod is behind, deploy first rather than
recording against localhost. If the surface is dark at record time, fall back to
"parameterized with a playability proof" and keep shot 1 on the receipts strip,
which reads real certificate numbers either way.

If the translator or generator is down at record time, fall back to the preset
worlds — they run the same certified generator with no LLM — and to the
standard sequence below, which still holds:

| Time | Show | Say |
| --- | --- | --- |
| 1:00–1:12 | Boot → world ready. Play control is visible before the arena. **Champion setup** stays collapsed. Press **Play**; follow green champion. Amber valley / teal ridge. | "This is my agent, not my avatar. I name it, tint it, then develop its policy." |
| 1:12–1:30 | Live race. If a **contested-ground** cue fires, note it's presentation only — routes and pickups decide the score. Flood tip or scorebug flood window. | "The rival contests resources. Floods expose whether my route choices work." |
| 1:30–1:45 | Finish → **Replay**. Scrub to a recorded decision. Pick a supported alternative road (button or the route itself) → **Draft correction** → **Approve** in Coach → **Train**. | "That correction becomes weights — not a saved prompt. Pickup and banking home are shared controller rules; what I taught is route preference." |
| 1:45–2:05 | Show the **Lesson comparison** card: parent vs trained banked, signed **Score change**, first different accepted decision. **Watch the lesson** replays the trained run with the Parent ghost. Do this BEFORE Reset — switching mode clears the comparison. Read the actual delta honestly — it may be positive, zero, or negative; it is not a guaranteed improvement. If the score dips, point out the note that small lessons can regress before they generalize. | "Same practice course, same rival, same controller — this is matched practice evidence, not a held-out ranking." |
| 2:05–2:30 | Reset → **Match**. Coaching locked. Play held-out layout. Outcome. If cloud sync is offline, point out the Coach status: progress remains saved in this browser and queued changes retry when connectivity returns. Convex lineage strip if online. | "Weights are frozen. Different floods and cores. I cannot help it." |
| 2:30–3:00 | Credits that are true (World Labs Spark bursts / Marble provenance, Mint rover, Convex sync); print/share if time. Reset. | "The world is the test. Developing the competitor is the game." |

If no contested-ground cue fires live, do not fake one — point at the **Focus** fingerprint and say proximity cues are presentation only; score comes from routes, pickups and banking (`services/arenaEncounter.ts`).

The schedule is presentation pacing, not training latency. Benchmark the real workflow before deciding which parts run live.

## Evidence That Must Be Visible

- Which baseline or parent checkpoint is acting (Style / Active brain).
- Champion **name / look** and **focus fingerprint** when coaching data exists — it summarizes approved notes, it is not a measured competitive-strength readout.
- The recorded observation and decision being corrected.
- Recorded alternative → draft correction → approved example → Train → new checkpoint name.
- Post-train focus line when present.
- Whether the match is live or replayed and whether its scenario is held out.
- Frozen weights and disabled coaching during Match.
- Actual actions and consequences (scorebug, race feed) — not only language.
- Flood / layout variables and how the bot responded.
- Evaluation sample count / comparison when you show Train results.

## Sponsor Explanation

Use only the lines corresponding to verified integrations:

- **World Labs:** Spark bank/collect bursts live on screen; Marble world provenance in git history (assets removed Sep 26); playable ground is the authored Sandstone Basin mesh (see HACKATHON addendum).
- **Mint:** champion rover GLB in the arena (and print STL derived from it).
- **Convex:** dual-writes examples, training jobs, checkpoints, and match summaries under a browser guest key when configured.
- **Tripo:** do not claim unless a Tripo asset is actually on screen.

Keep the learned policy distinct from the language-model coach, authored navigation graph, shared steering controller, and physics engine.

## Reliable Presentation Path

1. Pin the world, collider, route graph, rules version, baseline, and evaluated checkpoint.
2. Preload on the presentation device; hard-refresh [clawdy.trustfall.xyz](https://clawdy.trustfall.xyz/) or local `npm run dev`.
3. Keep one known practice example set and Match mode ready; optional prepared checkpoint labeled as prepared.
4. Save a fallback recording of a real complete run, including training provenance and results.
5. If training is too slow live, label the prepared checkpoint and recorded training explicitly. Do not fake a progress bar.
6. If a run diverges, use its real outcome or the labeled recording. Never secretly steer the competitor.
7. Reset restores episode state and the selected checkpoint — no wallet, queue, or console steps.
8. Help drawer answers “what do I do?” without leaving the compact UI.

## Do Not Demo

The retired wallet, auction, vehicle-rental, treasury, chain, and indexer flows are not part of this product. Do not fill a missing learning step with them. Do not substitute a hand-authored route switch for a trained policy and call it learning. Do not promise ranked auth — guest-key Convex is exhibition sync only.

Use [SUBMISSION_CHECKLIST.md](SUBMISSION_CHECKLIST.md) to record readiness before presenting.
