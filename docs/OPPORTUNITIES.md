# External Opportunity Register

> Status: **active portfolio register** — updated Dec 14, 2026.
> Product authority remains [HACKATHON.md](HACKATHON.md). External opportunities are campaigns that should compound the same product spine; they are not permission to build parallel products.

## Operating rule

Clawdy has submitted CLAY Hackathon III and remains committed to the Kaggle Smart Buildings competition. Snapmaker U1 is dormant fallback scope only. Tripo Canvas and Vast are closed build windows; their results and lessons remain useful artifacts. The long-term asset is the shared training league:

**watch → coach → approve examples → train → compete → replay → improve.**

Every external entry must produce at least one reusable artifact that strengthens that loop after the deadline has passed. If an opportunity cannot produce such an artifact, it is marketing only and should be timeboxed hard.

| Opportunity | Deadline | Status (Dec 14) | Long-term artifact it must leave behind |
| --- | --- | --- | --- |
| [CLAY Hackathon III](#clay-hackathon-iii) | Dec 31, 2026 | **Submitted Dec 13; post-event review pending** | A durable evidence layer for trained agents: canonical proof packs, independent replay/policy verification, guided first loop, publish ceremony and league/host surfaces |
| [Build Break (Convex)](BUILD_BREAK.md) | Jan 15, 2027 (weekly prizes) | **Entered Dec 15; first submission targeted Week 2 (Dec 21–27), re-enter weekly** | Partner integrations that are real product features (voice coaching, coach memory, verification infra) plus the `hackathon.md` public build log |
| [Snapmaker U1 Innovation Fund](#snapmaker-u1-innovation-fund-fallback) | Dec 24, 2026, 23:59 UTC | **Fallback only — not active unless SolderSight aborts** | Manufacturing-aware printability/materialization diagnostics for generated game assets; no permission to become a generic CAD tool |
| [Kaggle NeurIPS 2026 Smart Buildings](#kaggle-neurips-2026-smart-buildings) | Jan 15, 2027, 17:59 UTC | **Committed; research done, build not started** | A generalization/control research track: certified domain randomization, held-out evaluation discipline, and optionally an OpenReview paper |
| [Tripo Agentic Canvas Workflow Challenge](#tripo-agentic-canvas-workflow-challenge) | Closed Nov 27, 2026 | **Archived — submitted; outcome not recorded in this register** | Export-rights/credit-ledger lessons and the still-open need to migrate Forge to the current Tripo API |
| [Vast.ai Fall Showcase](#vastai-fall-showcase) | Closed Nov 29, 2026 | **Archived — cloud run complete and cost results measured; submission/outcome not recorded in this register** | A remote-training pipeline and measured cost-per-champion artifact (~$0.09 per selected champion in the recorded run) |
| [Victoria VR AI Builder Hackathon](#victoria-vr-ai-builder-hackathon-archive) | Closed; winners Nov 25, 2026 | **Archived — submitted, did not win or place** | Winner-informed post-mortem lessons; keep the useful prompt-to-world/certificate work as product evidence |
| [Tripothon S1](TRIPOTHON.md) | Closed Oct 5, 2026 | **Archived** | Historical tool-use and provenance record only |

## Portfolio sequencing

1. **CLAY is submitted; do not reopen it casually.** The submission completion is recorded in [CLAY_HACKATHON_III.md](CLAY_HACKATHON_III.md). Only critical correctness fixes, organizer requests, or post-event review work should touch that track now.
2. **Build Break runs alongside product work.** Entered Dec 15; first submission Week 2 (Dec 21–27) with Convex + Sentry, then weekly re-entries as AssemblyAI voice coaching, Supermemory coach memory, and one verification-infra partner land. See [BUILD_BREAK.md](BUILD_BREAK.md). Integrations must be real product features — the gameplay plan's P0/P1 items take precedence over judge-bait.
3. **Snapmaker stays dormant unless explicitly activated.** SolderSight is the owner's priority Snapmaker submission in another repository. Clawdy's U1 fallback activates only if that benchmark hits an early abort gate and the owner chooses the narrower [ForgePrint U1 scope](SNAPMAKER_U1_FALLBACK.md); otherwise do not spend product time on it.
4. **Independent product maintenance: Tripo v3 migration.** Migrate and pilot the Forge API path because the production integration depends on it, not because the Canvas challenge remains active.
5. **After the CLAY submission freeze: Kaggle foundation.** Build the environment adapter and baseline before committing deep training compute. The paper track starts as a method outline, not as a January rescue.
6. **Closed windows stay closed.** Tripo Canvas, Vast, Victoria VR, and Tripothon artifacts inform execution but do not create new scope unless a documented outcome or obligation appears.

## Snapmaker U1 Innovation Fund fallback

Detailed activation contract, competitive read, scope, and abort gates: [SNAPMAKER_U1_FALLBACK.md](SNAPMAKER_U1_FALLBACK.md).

- Forum submissions close Dec 24, 2026, 23:59 UTC.
- Owner has no U1 access, so any entry is U1 Hardware Sponsorship, not Cash Fund.
- The existing GLB→STL print kit is evidence of groundwork, not a competitive submission.
- Fallback thesis: ForgePrint U1 — AI-generated game assets converted into manufacturing-aware, material-assigned print packages.
- Hard rule: this is a contingency, not a parallel startup. If the narrow multi-material/package validation cannot be shown, skip the competition.

## CLAY Hackathon III

Detailed execution contract, acceptance gates, risk register, and post-event review template: [CLAY_HACKATHON_III.md](CLAY_HACKATHON_III.md).

- Event page: <https://hackathon.lofitheyeti.com>
- Submissions close Dec 31, 2026; exact timezone still needs organizer confirmation.
- Required submission items: project title, description, square logo, public GitHub repository, and a 3–5 minute demo video.
- Optional but useful: website, additional docs, and an on-chain Package ID.
- Publicized lanes: mini-game featuring Lofi, AI product, or free entry. Clawdy is positioned as an AI product/free-entry hybrid rather than a Lofi mini-game.

### Long-term build intent

The reusable artifact is a portable evidence layer for trained agents:

- canonical checkpoint/evidence-pack schemas and strong digests;
- a public certification match format that does not leak hidden evaluation material;
- independent replay/policy verification outside the browser UI;
- Walrus-backed artifact storage with a minimal Sui hash anchor;
- publish ceremony, proof viewing, and host/league surfaces that make the league more legible;
- the guided first coaching loop that the product roadmap already needs.

### Binding boundary

The chain layer is evidence infrastructure only. It must not reintroduce wallet onboarding, chain selection, payments, auctions, token rewards, financial roles, or a gameplay dependency on chain availability. Mainnet writes require separate owner approval after a cost dry-run; this register does not authorize spending.

## Tripo Agentic Canvas Workflow Challenge

- Event page: <https://studio.tripo3d.ai/event/agentic-canvas-1103>
- Publicly stated requirements: build an original workflow in Agentic Canvas, no templates; make the project public (“Anyone with the link”); submit link, name, and use case.
- Judging emphasis: clean geometry, sharp textures, fresh node combinations.
- Reward: $900 total cash prizes; 500 Studio credits for qualifying creators.
- Deadline: Nov 27, 2026, 23:59 UTC.

### Credit and access boundary

Do not conflate credit systems:

- The local Clawdy **API** key showed **18,900 API credits available and 0 frozen** through `GET https://openapi.tripo3d.ai/v3/account/balance` on Nov 27.
- Tripo states that **Studio credits and API credits are separate**. Agentic Canvas consumes Studio credits, so the API balance does not prove Canvas budget.
- Studio free-plan credits are limited, exports can be plan/model dependent, and free-tier outputs may carry public/non-commercial restrictions. Check the actual Studio plan, credit balance, export dialog, and licence terms before generating.
- Planning and rearranging nodes is free; generation consumes credits. Failed tasks are generally refunded, but usage history should be checked before retrying.

### Entry shape, if the preflight passes

**The execution kit is [TRIPO_CANVAS_ENTRY.md](TRIPO_CANVAS_ENTRY.md)** — exact node chain, input descriptor, use-case copy, and submission checklist, with the Victoria lessons applied (mass-audience framing, judge-as-creator, visual quality first). Execute from that file, not from memory.

Summary: one sentence → two production artifacts (game GLB + print STL/3MF) in a duplicatable canvas, framed as a reusable workflow for any miniature or prop, not as Clawdy. Control mode, one asset, at most one corrective rerun per node, texture quality prioritized over everything else.

### Abort gates

Abort immediately if any of these fail:

- Agentic Canvas is not enabled for the account.
- Studio credits cannot cover the planned chain.
- Required export formats are unavailable on the current plan.
- The first generated result is not clean enough to reach a credible submission inside the timebox.

Hard timebox: preflight 15 minutes; total effort no more than 3 hours; stop early enough to protect the Vast sprint.

### Product dependency independent of the challenge

`convex/forge.ts` and `scripts/tripo-generate.mjs` still target the legacy v2 API. Tripo's current API is v3, and v2 is documented as scheduled for shutdown after Oct 31, 2026. On Nov 27 the v2 balance and validation endpoints still answered locally, so the earlier Cloudflare 1010 observation should be treated as endpoint- or time-specific evidence, not proof that every v2 path is already dead. That does not make v2 safe to keep.

Before any new player-facing Forge generation:

1. Migrate creation/polling to v3 (`POST /generation/text-to-model`, `GET /tasks/{task_id}`).
2. Run one low-cost pilot end to end.
3. Verify task status, credits consumed/refunded, output URL shape, GLB size/orientation/render, and failure refund behavior.
4. Keep the 2-per-account and 2,000-credit global caps unless the owner explicitly changes them with demand evidence.

## Vast.ai Fall Showcase

Detailed research and entry framing: [VAST_SHOWCASE.md](VAST_SHOWCASE.md).

- Entries close Nov 29, 2026, 11:59 PM PT.
- The entry must be a new build started Nov 4 or later. Clawdy itself is not eligible as the entry; Clawdy code may be reused as a disclosed library.
- At least one cumulative GPU-hour on the entrant's own Vast account is required. More spend does not improve judging.
- Current framing: a new standalone self-play training pipeline that trains a game-playing policy on a rented GPU and produces a frozen champion checkpoint compatible with, or comparable to, Clawdy's checkpoint contract.

### Long-term build intent

The reusable artifact is not a one-off demo. It is the remote-training seam Clawdy currently lacks:

- a repeatable remote training job;
- a held-out evaluation harness running outside the browser;
- checkpoint export/round-trip discipline;
- cost-per-champion accounting;
- evidence that a frozen artifact behaves differently without live coaching.

### Minimum viable entry scope

1. Choose one policy family small enough to train repeatedly this weekend.
2. Reuse the existing scenario/eval harness as a disclosed library where possible.
3. Train remotely, evaluate held-out locally/remotely, and save all configs/seeds/checkpoints.
4. Show the trained checkpoint winning or changing behavior in an unedited clip.
5. Publish the write-up with exact GPU type, wall-clock cost, credit spend, and failures.

Abort or narrow if there is no working trained artifact with evidence by the morning of Nov 29 PT.

## Kaggle NeurIPS 2026 Smart Buildings

Detailed research and workstreams: [KAGGLE_NEURIPS_SMART_BUILDINGS.md](KAGGLE_NEURIPS_SMART_BUILDINGS.md).

- Prize: $25,000 main leaderboard + $15,000 paper track.
- Deadline: Jan 15, 2027, 17:59 UTC.
- Submission format: notebook-only, no internet, ≤9h runtime; train remotely/locally and vendor a small checkpoint for inference.
- Core problem: one HVAC control policy generalizing across unseen buildings while balancing energy, carbon, and discomfort.

### Long-term build intent

This is the first non-game control domain for Clawdy's generalization thesis. The reusable artifact is a domain adapter and evaluation discipline, not just a Kaggle notebook:

- building/HVAC configs treated like certified worlds;
- domain randomization as breadth harvesting;
- Prove-style held-out evaluation where coaching/training selection cannot see final buildings;
- a paper-ready method story if the results justify it.

### First build gates

1. Environment adapter and observation/action contract before any RL scale-up.
2. Strong rule-based baseline first; learned methods must beat it on held-out buildings.
3. Track energy, carbon, discomfort, and generalization gap from day one.
4. If a policy family does not beat the baseline on held-out buildings within days, close that axis and record why.

## Victoria VR AI Builder Hackathon archive

Historical plan and packet: [AI_BUILDER_HACKATHON.md](AI_BUILDER_HACKATHON.md).

- Submission completed Nov 11, 2026 at 14:48:44 UTC.
- Winners were announced Nov 25, 2026.
- Outcome: **Clawdy did not win or place**.
- Post-mortem researched Nov 27, 2026 from the official winner and runner-up posts plus the open-source repos found below.

### Judging criteria (official, now known)

Impact 30% · Generalizability beyond the demo 25% · Demo quality and presentation 25% · Technical depth and execution 20%. Technical depth was the *smallest* weight — 55% of the score rewarded broad real-world impact and generalizability, not engineering rigor.

### Winners and what they built

| Place | Score | Project | What it is | Repo status |
| --- | --- | --- | --- | --- |
| 1st | 9.25 | **Theras AI** | Browser 3D world editor: text/voice/image → editable interactive environments. Procedural-by-prompt: geometry and shader surfaces generated in code (no asset files), 700+ model library, terrain sculpting, play mode, choice popups with picture previews before big builds | **Open source MIT**: [Theras-Labs/theras-ai-editor](https://github.com/Theras-Labs/theras-ai-editor) |
| 2nd | 7.10 | **Sayplay** | One sentence → short playable 3D game with objectives/controls/rules. Predefined components + deterministic logic + automated winnability checks. **Perfect Impact score** | Not found |
| 3rd | 6.95 | **Aether** | AI world studio on its own open-source TypeScript framework; conversational editing, automated playtesting bot that verifies a generated game can be completed | Not found (framework described as open source) |
| 4th | 6.35 | **Refloor** | Plain-language home design → furnished walkable 3D house. GPT-6 Luna interprets the brief, **Z3 solves the room layout**, working doors/lights/appliances, undo, live multi-user collaboration | **Open source**: [chigozzdevv/refloor](https://github.com/chigozzdevv/refloor) |
| 5th | 6.30 | **Draw3D** | Iterative human-AI collaborative CAD: sketches + voice + text, Three.js front end bridging to native FreeCAD/Blender | Not found |

Honourable mentions with public repos (all verified against the official runner-up post):

- **Incant Online** — voice-first action RPG; spoken spells become validated `IncantationSpec` JSON, a deterministic "Arbiter" math referee clamps game-breaking effects, Zod double-validation, mock mode works with no keys. [mikaelaMolina/incant-online](https://github.com/mikaelaMolina/incant-online)
- **PromptGoldberg** — one sentence → physics puzzle level. Beam-search solver **proves the level is solvable** before shipping it; 50-prompt adversarial judge set (49/50 fair, the one miss honestly reported); server re-runs the player's winning build and compares trace hashes before accepting a score. [neutrum/PromptGoldberg](https://github.com/neutrum/PromptGoldberg)
- **Agerous** — type events, a living 3D town reacts. "The AI proposes. A validator checks. A deterministic simulation decides." Hallucination rejection tests, 40-prompt fuzz campaigns, server-verified leaderboard replays, a published audit of what was fake vs verified. [Agozie180/Agerous](https://github.com/Agozie180/Agerous)
- **Worldsmith** and **Cerdic** — repos not found.

### The central finding

**Clawdy's core architecture was not a differentiator.** Every serious entry — winners and honourable mentions alike — used the same pattern: the LLM proposes structured data, deterministic code validates and decides, nothing the model says is trusted without checks. Incant's Arbiter, PromptGoldberg's solver-and-hash-verification, Agerous's propose/validate/decide pipeline, and Theras's "the model directs, code builds" harness are all the same thesis as Clawdy's bounded resolvers and eval gate. We built the right kind of system; so did everyone else who placed.

The winners separated themselves on the axes the rubric actually weighted:

| Dimension | Clawdy entry | Winning entries | Lesson |
| --- | --- | --- | --- |
| Impact framing (30%) | A training league for one niche game — deep value for a narrow audience | Mass-audience creation: anyone can build worlds (Theras), games (Sayplay), homes (Refloor), CAD parts (Draw3D) | Frame future entries around the broadest audience the artifact honestly serves. Sayplay won a perfect Impact score with simpler tech than ours |
| First-minute experience | Payoff requires minutes: watch → coach → train → prove, then a delta on a board | Sentence in → world appears in seconds, and the judge walks around inside it. Theras builds a 500-object city in ~19 s; PromptGoldberg levels in ~6 s | The magic moment must land in the first 10 seconds and the judge must be the one holding the prompt box |
| Judge as creator | Judges mostly watch a rover act; prompt-to-world was one feature among many | The judge types their own sentence and owns the result — the demo is about *them* | Make the evaluator the protagonist. A judge who creates something remembers it; a judge who spectates forgets it |
| Visual quality | Functional arena; material pass landed after the race footage was shot | Theras explicitly targeted "looks made, not flat colored blocks" — shader surfaces, chamfers, wet-ground reflections; Refloor/Draw3D polished walkthrough spaces | Visual craft is not optional garnish; in a 25%-demo-quality rubric it *is* the score |
| Generalizability (25%) | One game, one arena family, league structure | Platforms: editors, frameworks, CAD workflows, reusable libraries (Theras 700+, PromptGoldberg 503 shape recipes) | Present the artifact as a reusable capability with the demo as one instance, not the whole product |
| Evidence discipline | Eval gate, honest limitations, browser-verified claims | **Equal or better**: PromptGoldberg's 50-prompt judge table, Agerous's fake-vs-verified audit, replay-verified leaderboards | Keep our proof discipline — but it is table stakes at this level, not the winning edge. Don't trade surface impact for marginal extra rigor |
| Scope discipline | Large surface (worldgen + forge + league + video) landed in the final 24 h, footage partially stale | Focused loops, each deep in one direction; polish inside a narrow boundary | Fewer features, finished earlier, filmed once |

### What to preserve vs not repeat

**Preserve:** the validation-first architecture, honest evidence docs, replay verification, and the eval gate — the winners validate the same ideas, and they compound into the long-term product. The certificate-gated prompt-to-world work remains strategically correct.

**Do not repeat:** entering a deep-but-narrow systems demo into a rubric weighted toward mass impact and presentation; letting the payoff depend on minutes of judge attention; shipping the visual pass after the footage; treating the judge as a spectator.

### Reusable techniques worth studying from the winner repos

- **Theras AI** (`theras-ai-editor`, MIT): tiered model harness — Tier 0 instant library placement with no model call, Tier 1 one-call brief → user choice popup with picture previews → deterministic generators, Tier 2 tool loop; per-build "site records" so the model reads what it built; taste/scope/place decisions forced back to the user in code. Directly relevant to Clawdy's coaching-intent and forge paths.
- **PromptGoldberg**: adversarial fixed prompt-set testing with an honest published results table; server-side replay verification of player claims; bring-your-own-key provider abstraction.
- **Agerous**: the fake-vs-verified audit document pattern; fuzz campaigns over seeded scenarios; "rejected honestly, never silently replaced by a guess" as a tested invariant.
- **Refloor**: constraint solver (Z3) for layout validity — a stronger version of Clawdy's playability certificate idea, applied to placement problems.
- **Incant Online**: characterful in-world explanation of clamped/rejected requests (the Arbiter speaks in lore) — rejection as a product feature, not an error message.

## Historical archives

- [TRIPOTHON.md](TRIPOTHON.md): closed Oct 5, 2026. Historical tool-use evidence and provenance; no open obligations.
- [AI_BUILDER_HACKATHON.md](AI_BUILDER_HACKATHON.md): closed Nov 25, 2026. Historical submission packet and future post-mortem record.
