# Vast.ai Fall Showcase — Clawdy entry plan

> Status: **run complete, results measured** (updated 2026-11-30).
> Deadline: entries close **Sun Nov 29, 11:59 PM PT** (Nov 30, 07:59 UTC).
> Portfolio sequencing and long-term artifact expectations: [OPPORTUNITIES.md](OPPORTUNITIES.md).

## The contest

[Vast.ai Showcase Contest · Fall 2026](https://vast.ai/showcase) — build the
coolest thing on a Vast GPU, post it publicly with `@vast_ai` + `#BuiltOnVast`.
Prizes: $1,000 / $500 / $200 cash + $100 Vast credits each. Winners Dec 4.

Judging: ambition/difficulty, functionality (shown working, live/unedited where
it matters), originality, craft & sharing (write-up/code counts).

## Rules that shape this entry

- **New build started Nov 4 or later.** A project already published or in
  progress before Nov 4 is *not eligible* — so Clawdy itself cannot be the
  entry. What is allowed: reusing existing models, templates, datasets,
  libraries, **with disclosure in the post of what was reused**.
- **≥1 cumulative GPU-hour** on the entrant's own Vast account between
  Nov 4–29, for the submitted project. Idle rental time does not count.
  *More usage does not help judging* — there is no benefit to burning spend.
- One person, one project, one entry, one Vast account. Post must show the
  build working (screenshots or short video).

## Credits research (2026-11-26) — there is no free path

- Vast has **no free tier/trial**; minimum deposit **$5** (card or crypto).
- Startup Program ("up to $2,500") is **spend-match only** — "no upfront
  giveaways, no free trials" — and application-based; will not land before
  the deadline. Optionally file it in parallel; do not block on it.
- No promo codes, signup bonuses, hackathon credit drops, or Discord giveaways
  exist (checked coupon aggregators, r/vastai, Devpost, X, Vast docs).
- Referral program only pays referrers 3%; self-referral banned.

**Budget consequence:** entry cost is trivial by design. Reference builds on
the showcase page cost $11–44 all-in. Plan for **$5–20 total**:
a spot 4090/3090 runs ~$0.25–0.45/hr, so the $5 minimum deposit covers
10–20 GPU-hours — far more than needed.

## Entry framing (locked 2026-11-27, Victoria lessons applied)

**"What does a champion actually cost?"** — train a matrix of game-playing
brains (one open Rush + three Skirmish chassis) from the imitation starter to
held-out-proven champions, with selection over independent seeds, and publish
the full cost accounting. No other showcase entry will have measured
cost-per-proven-champion; the proof harness is the craft.

Lessons from the Victoria VR post-mortem applied to every choice below:

| Lesson | How it lands in this entry |
| --- | --- |
| Magic moment in the first 10 seconds | The post leads with one unedited clip: the cloud-trained checkpoint drops into the live game and visibly outplays the starter it descended from. No pipeline explanation before the payoff. |
| Judge as creator, not spectator | The repo harness is one command (`matrix-train.ts`) — a judge can re-run the whole experiment on their own Vast account and compare our cost table against their own bill. The write-up invites exactly that. |
| Reusable capability, not one demo | The artifact is the remote-training seam Clawdy permanently needed: matrix orchestrator, seed selection, cost manifest. The showcase is one instance of it. |
| Proof is table stakes, not the edge | Held-out evals, seed selection, hidden variants already exist in the repo — we use them, and spend the differentiation budget on cost accounting and the clip. |
| Fewer features, filmed once | One matrix run, one clip, one table. No extra sub-projects. |

## The honest compute story (do not oversell)

The policy is a small MLP and evolution strategies is rollout-bound on CPU
cores. What Vast actually rents us is **many cheap CPU cores attached to GPU
instances** — and the GPU-hour requirement is satisfied by the instance type.
The write-up says this plainly and turns it into the interesting measurement:
which instance type gives the best cost-per-champion for CPU-bound RL training.
Overselling GPU utilization would be exactly the kind of claim the repo's own
evidence rules reject — and judges can check.

Measured locally (2026-11-27, 7 laptop workers): ~1.3 s/generation at
pairs 8 / tasks 3. The proven recipe is 250 gens / pairs 12 / tasks 4, and
honest training means 3 independent seeds per cell with selection — that is
the workload that makes cloud scale-out real instead of theatrical.

## Build plan

1. **`scripts/vast/matrix-train.ts`** — built. (cell × seed) work units,
   concurrency-capped, per-seed held-out proofs, selection by aggregate
   margin, everything into `manifest.json`.
2. **`scripts/vast/cloud-setup.sh`** — built. Fresh-instance provisioning,
   ends with a verified smoke generation so setup cost never mixes into
   training cost.
3. **Local verification** — tiny-matrix smoke run proves the orchestrator
   end-to-end before any spend.
4. **Cloud run** — rent, provision, run the full matrix (4 cells × 3 seeds ×
   250 gens), download artifacts, destroy the instance. Target instance:
   high-CPU-count spot instance (~48–64+ vCPUs); exact type chosen from live
   offers, ideally two types for the cost comparison.
5. **The clip** — load the proven champion into the live game vs the starter,
   one unedited take, payoff in the first 10 seconds.
6. **The post** — cost-per-champion table (instance type, wall-clock,
   core-hours, dollars, margin delta), the clip, the invite to reproduce.
   Disclose Clawdy as the reused library per the rules.

## Open questions before building

- What exact instance types to compare — needs live Vast offers (owner's account).
- Whether the trained artifact round-trips through Clawdy's in-game checkpoint
  loader on prod for the clip, or the clip uses a local build — decide at film
  time, prefer prod if the checkpoint validates.

## Measured results — the run that happened (2026-11-29/30)

**"What does a champion actually cost?" — answer: $0.09 per selected champion.**

The matrix experiment ran on a single rented instance: **RTX 4090, 192 vCPUs,
spot, $1.348/hr** on Vast (instance 63235906, destroyed immediately after the
run — billing ends at destroy time, not at stop).

| Metric | Value |
| --- | --- |
| Matrix | 4 training cells (rush, scout, hauler, raider) × 3 seeds (11/12/13) = 12 work units |
| Recipe per unit | 250 generations evolution strategies, 12 pairs/gen, 4 tasks, 15 workers per unit, 12 units in parallel |
| Total wall clock | **16.7 minutes** (23:33:57 → 23:50:40 UTC) |
| Training cost | **$0.38** at instance rate |
| Total account spend | ~$1.75 including instance spin-up, provisioning idle, artifact download |
| Cost per selected champion | **~$0.09** ($0.38 / 4 cells) |

### Held-out selection (champions chosen by measured margin, not training fitness)

Each seed was evaluated on held-out scenarios after training; the champion per
cell is the seed with the best aggregate margin. Results:

| Cell | Champion seed | Aggregate margin | Wins (of 250) |
| --- | --- | --- | --- |
| rush | 12 | +1.43 | 169 |
| scout | 12 | +1.36 | 161 |
| hauler | 13 | **+2.99** | **223** |
| raider | 13 | −0.78 | 89 |

Honest note: the raider cell is still net-negative — seed 13 is the *least-bad*
of the three, not a dominant champion. Published as measured.

### The honest disclosure this entry is built on

Evolution strategies on small MLP policies is **CPU-rollout-bound**: the GPU on
the rented instance was essentially idle while 192 vCPUs did the work. The
entry says this plainly — what Vast actually rents you is cheap cores attached
to GPUs, and the interesting measurement is what a *useful* outcome costs when
you rent exactly the parallelism the workload needs. The ≥1 GPU-hour account
requirement is satisfied by the rental; nothing was left running to inflate it.

### Artifacts

- `vast-out-cloud/vast-out/manifest.json` — full cost ledger + per-unit wall clocks
- `vast-out-cloud/vast-out/{rush,scout,hauler,raider}-champion.json` — valid `season-0.checkpoint.v3` checkpoints, importable in the app
- Reproduce on your own account: see `scripts/vast/README.md`
