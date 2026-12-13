# Gameplay improvement plan — post-CLAY submission

Status: active implementation plan, written after the CLAY Hackathon III submission. This is a product-development plan, not a claim that the work below already exists.

## Purpose

Clawdy's correctness evidence is strong: deterministic matches, training artifacts, replay validation, eval gates, and public proof packs. The open product question is simpler and harder:

> Does a fresh player understand what they coached, see it change, and care enough to try again?

The next gameplay work should improve that causal loop before adding more content.

## Constraints while CLAY judging is open

- Keep the submitted production flow recognizable to judges who compare the live app with the demo video.
- Do not change scoring, hidden evaluation material, action contracts, policy architecture, or proof semantics as part of presentation work.
- Keep scored Prove locked. Presentation and unranked coaching affordances must never mutate a scored match.
- Larger gameplay changes should be developed behind a branch, preview deployment, or explicit feature flag; merge to production only after focused tests, browser verification, and regression.
- Do not fake training outcomes. It is acceptable to design a better teaching scenario; it is not acceptable to cherry-pick or alter a result after the fact.
- Preserve the eval pin `53f3d95c3d9b` unless a deliberate rules/version bump is separately approved.

## Product diagnosis

The current first-training payoff is honest but often weak. A typical first loop can change many decisions while producing a negative score delta. That is realistic, but as a first emotional payoff it can read as:

> “I did everything right and made it worse.”

The improvement is not to hide that outcome. It is to make the learned behavioral change visible, measure more than score, and design teaching scenarios where the player's coaching has a clearer causal effect.

Because the player never drives, spectating is not passive presentation. Spectating is a core gameplay mechanic. The player must be able to understand what the rover intended, where it failed, and what they want to change.

## Priority order

### P0 — Human evidence before design expansion

Run the existing first-loop playtest in [PLAYTEST.md](PLAYTEST.md) with fresh players before committing to broad new systems.

Measure:

- seconds to first race;
- whether players understand they are coaching rather than driving;
- whether they open replay without prompting;
- whether Train reads as progress or a dead end;
- whether the behavior comparison is understood;
- whether they voluntarily want another run;
- whether locked Prove states read as intentional.

The rung-1 experiment in [RUNG1_EXPERIMENT.md](RUNG1_EXPERIMENT.md) remains the human validation gate. Deterministic replays, eval gates, brackets, and internal demos are correctness evidence, not evidence that a human wants run two.

### P0 — First-training payoff legibility

Make the first coaching payoff causal and visible.

Target changes:

1. Design a canonical first-lesson scenario around one visible, coachable weakness:
   - waiting too long before banking;
   - crossing a flood zone inefficiently;
   - overcommitting with full cargo;
   - repeatedly choosing a costly road.
2. Let doctrine-generated lessons target that weakness.
3. Measure more than score:
   - flood exposure reduced;
   - stalls or recovery time reduced;
   - first bank happened sooner;
   - cargo loss avoided;
   - route discipline improved;
   - decisions changed at meaningful junctions.
4. Auto-open or prominently offer the first meaningful divergent decision after training.
5. Present parent and trained behavior as a ghost or side-by-side replay, not primarily as a table.
6. If score still dips, explain the behavior plainly: what was learned, what improved, and what cost remained.

Acceptance: a fresh player can answer “what did my coaching change?” without reading raw numbers or trusting marketing copy.

### P0 — Spectator comprehension

Make match watching legible enough to support coaching.

Target changes:

- decision spotlights at important junctions, showing the chosen route and the main alternative;
- event callouts for full cargo, flood danger, contested cores, steal opportunities, and recovery;
- automatic emphasis around steals, escapes, bumps, first banks, and major route choices;
- a short post-race highlight reel before the full replay;
- a compact race-stakes strip showing cargo, danger, route intent, and what matters now.

Use existing primitives where possible: decision captions, match timelines, event-driven cinematics, steal highlights, practice comparisons, and replay ghosts. Do not build a separate narration system that invents explanation the evidence cannot support.

Acceptance: before coaching, a player can say what the rover was trying to do, where it failed, and what they want changed.

### P1 — Training dojo

Add short 15–30 second scenarios that each teach one skill. These complement, rather than replace, the full race.

Candidate scenarios:

- flood discipline — collect, then bank before the flood;
- energy management — safer road versus faster costly road;
- rival awareness — avoid or exploit a contested core;
- cargo discipline — do not overextend with a full load;
- steal defense — protect a nearly full load.

Target loop:

```text
watch one full race
→ identify weakness
→ train in a short dojo scenario
→ prove it in the real arena
```

Acceptance: one coaching iteration can complete in under two minutes and still uses the same observation/action/replay contracts as the full game.

### P1 — Carefully expanded in-race agency

The mid-race route call is valuable because it creates authorship without direct driving. Expand it only after comprehension work:

- allow a small number of calls per unranked Clash, with visible cooldown;
- make each call create a training lesson;
- show whether the call paid off;
- keep scored Prove completely locked;
- consider a simple pre-race intent selector — careful, greedy, aggressive, or custom doctrine — as a legible starting personality rather than a replacement for training.

Acceptance: players feel authorship during the race while the no-driving rule remains obvious.

### P1 — Chassis legibility and balance

Do not add chassis or modules until the existing three are understandable and viable.

Current evidence says the build system is not balanced: Scout is ahead, Hauler is weak in Rush, and Raider still trails in Skirmish despite improvement. Multi-seed evidence is required before claiming balance.

Gameplay work:

- make Scout vision visibly matter;
- make Hauler capacity matter in ordinary races;
- make Raider steal behavior legible and occasionally decisive;
- add callouts when a perk matters, such as “Scout spotted the far core”, “Hauler carried one extra core”, or “Raider stole the cargo”;
- rebalance only through measured multi-seed benches.

Acceptance: players can perceive when a chassis perk changed the match, and bench results do not show one obviously dominant build.

### P1 — Asynchronous league loop

After the first-session loop improves, strengthen retention through asynchronous competition:

- publish ceremony;
- first suggested challenge;
- replay library;
- “while you were away” heartbeat;
- prominent daily Prove board;
- one-tap full-time share/challenge;
- challenge links of the form “my trained brain beat the house — can yours?”

The desired feeling is that the champion has a life between sessions: you train it, publish it, go away, and later discover whom it raced and what happened.

### P2 — Course curriculum and game feel

Only after the causal loop is stronger:

- add course-family curriculum with explicit learning challenges;
- improve chase/follow camera framing;
- improve flood telegraphing;
- strengthen collision, steal, and banking feedback;
- improve chassis silhouettes and movement readability;
- tune audio cues around important decisions.

Do not lead with visual polish. It cannot rescue a weak causal loop.

## First implementation slices

These slices are ordered so each can ship independently.

### Slice 1 — richer comparison evidence

Extend the existing practice-comparison/behavior-delta evidence with player-meaningful metrics:

- first meaningful divergence time;
- first bank time for parent and trained brain;
- flood exposure time;
- recovery/stuck time;
- cargo loss events;
- action-class changes tied to route decisions;
- short plain-language outcome facts.

This slice should be pure/testable wherever possible and should not change simulation behavior.

### Slice 2 — payoff presentation

Use the richer evidence in the comparison UI:

- lead with what behavior changed;
- show supporting facts as visual chips;
- make the first-divergence jump prominent;
- prepare the UI for ghost or side-by-side evidence without requiring that larger feature in the same change.

### Slice 3 — decision spotlight surfacing

Surface existing decision/caption/timeline evidence during live races and review:

- selected route plus best alternative at major junctions;
- concise event callouts;
- post-race highlight moments.

This must remain evidence-derived and presentation-only.

### Slice 4 — human playtest loop

Run the formal playtest and use the findings to reorder the next implementation slices. Do not treat agent-driven browser verification as a substitute for unaided human playtesting.

## Metrics

Instrument and review:

- time to first Play;
- first Clash completion rate;
- live-call usage rate;
- replay-open rate after a run;
- approval count before first Train;
- first Train completion rate;
- comparison expansion/jump rate;
- second-run intent or actual second run;
- share/challenge events;
- return-session events.

## Deferred until the loop is stronger

- new terrain generation;
- new modes;
- new chassis or modules;
- more proof/chain machinery;
- Forge expansion;
- ranked ladder expansion;
- broad visual reskinning.

## Review rule

After each slice lands, record what was verified in the roadmap or the relevant evidence log. After judging, review this plan against actual judge feedback and human playtest evidence; do not rewrite the plan retroactively to make the outcome look better.

## Implementation log

### 2026-12-13 — first comparison-payoff pass

Implemented the first part of Slices 1–2:

- added `services/comparisonInsights.ts`, deriving first-bank timing, sampled flood exposure, flooded-route choices, recovery count, and Rush cargo loss/steal facts from the existing parent/trained comparison recordings;
- added evidence-beyond-score chips to the lesson comparison so a negative score can still show concrete learned behavior, such as an earlier first bank or reduced flooded-route exposure;
- added a concrete next-coaching-move state when training produces no visible accepted-decision change, instead of implying that the player should watch a meaningful difference that does not exist.

Verification: comparison-insight and workbench-panel tests pass; a real browser guided-loop run in the Daytona sandbox produced a `-4` score delta while correctly surfacing “First bank 6.5s sooner”, “13.0s less flood exposure”, and “4 fewer flooded-route choices”; a fresh browser boot after the CSS change completed without console errors. Final Daytona regression: lint 0 errors with the existing 6 warnings, 97 test files / 912 tests passed, eval gate PASS with pin `53f3d95c3d9b`, and production build PASS.

Still open: human playtests, ghost/side-by-side replay, stronger first-divergence presentation, decision spotlights, and the training dojo. This pass does not change simulation, training, rules, scoring, or proof behavior.
