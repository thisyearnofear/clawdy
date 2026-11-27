# Kaggle — NeurIPS 2026 Smart Buildings

**Competition:** [Smart Buildings Competition](https://www.kaggle.com/competitions/neurips-2026-smart-buildings)
**Prize:** $25,000 main leaderboard + $15,000 paper track (OpenReview) · **Leaderboard deadline:** 2027-01-15 17:59 UTC (per Kaggle API) · **Paper-track deadline:** recorded here as 2027-01-15; verify the current OpenReview timeline before relying on it
**Status:** committed long-term track; research done, build not started (updated 2026-11-27). Portfolio sequencing and build gates: [OPPORTUNITIES.md](OPPORTUNITIES.md).

## Task

Build **one HVAC control policy** that generalizes across commercial buildings
it has never seen (varying size, layout, weather, materials, HVAC topology),
jointly minimizing **energy + carbon + discomfort**. Hybrid action space,
5-minute control steps, evaluated on held-out simulated buildings. The goal is
policy *transfer* — a building foundation model, not a per-building optimizer.

## Submission format (code competition)

Notebooks only: CPU or GPU notebook ≤ 9 h runtime, **internet disabled**,
freely-available public external data allowed (incl. pre-trained models).

**Paper track:** papers on OpenReview are eligible regardless of leaderboard
round; awards judge **method quality, novelty, and writing** — not the metric
alone. A strong writeup can win paper money even without a top leaderboard
score, and vice versa.

## Why Clawdy

Clawdy is already a policy-training arena whose core thesis is generalization:
train a champion in Clash, then **Prove on held-out boards where coaching goes
dark**. Its generated worlds are *certified playable before shown* — the same
discipline needed for valid building configurations during training.

## Workstreams

1. **Env adapter** — map the competition's building/HVAC config schema into a
   clawdy-style world description; reuse the certificate ladder to reject
   invalid configs before they reach training.
2. **Policy loop** — coach/train/replay machinery applied to the comp's hybrid
   action space (setpoints + discrete modes at 5-min steps).
3. **Generalization eval** — train on a building subset, Prove on held-out
   buildings; track energy/carbon/discomfort as the three-axis objective.
4. **Submission packaging** — Kaggle notebook, ≤9 h, no internet: policy weights
   + inference code must be vendored; training happens locally/Modal, the
   notebook only loads the checkpoint and acts on unseen buildings.
5. **Paper (optional, $15K track)** — the generalization story (certified
   domain randomization, coaching-goes-dark Prove) is inherently writeup-worthy;
   OpenReview deadline Jan 15 matches the leaderboard deadline.

## Timeline

- Now → mid-Dec: env adapter + baseline policy + Prove-loop iteration.
- Jan: freeze checkpoint, package offline notebook, submit.
- By Jan 15: leaderboard submission + optional OpenReview paper.

## Strategy (grounded in kytos VCC 2026 postmortem)

- **Multi-metric from day one.** Energy + carbon + discomfort + generalization
  gap = a genuine multi-component score. Track all axes per building-type;
  never optimize one at the others' expense (the one-metric-model failure).
- **Domain randomization = harvest breadth.** Maximize diversity of training
  buildings within the comp's generator/config space — the 222-datasets
  lesson applied to building parameters.
- **Held-out discipline.** Prove-loop on unseen buildings mirrors final eval;
  pre-declare expected deltas per training run; honest run log.
- **Offline-notebook constraint is a design input.** ≤9 h, no internet → small
  checkpoint, fast inference, vendored weights. Pin versions (kytos env-drift
  lesson).
- **Paper track is first-class.** $15K judged on method/novelty/writing — the
  certified-domain-randomization + coaching-goes-dark story is the writeup.
  Start the OpenReview draft mid-December, not in January.
- **Cut fast:** if a policy family doesn't beat baseline on held-out buildings
  within days, close the axis.

## Research findings (Tavily sweep, 2026-11-22)

**Closest prior competition — CityLearn (NeurIPS 2022, building energy
control):**
- Overview/results/lessons paper: proceedings.mlr.press/v220/nweye23a —
  SAC beat baselines but top-8 submissions were better; **poorly-tuned
  rule-based controllers (RBC) are competitive** — a strong simple baseline
  is table stakes before RL earns its keep.
- Environments: `ugr-sail/sinergym` (building sim gym for RL),
  `ibpsa/project1-boptest-gym` — worth studying their observation/action
  spaces and eval protocols.

**Generalization literature (the comp's actual problem):**
- **Building2Building** (UMass RLJ 2026) — large-scale benchmark for
  generalizable building control; read for eval methodology.
- *"Generalizing HVAC Control With Domain Randomized…"* (arXiv 2609.05822,
  ACM) — physics-informed normalizing-flow domain randomization for
  transferable HVAC control — directly relevant method for clawdy's
  certificate-gated world generation.
- CityLearn lesson applied here: the winning axis is **transfer to unseen
  buildings**, so the Prove-loop (held-out buildings, coaching dark) is the
  right eval — mirror their benchmark splits if the comp exposes building
  families.

## Compute placement (space-constrained Mac)

This Mac is storage/compute constrained — **all policy training and building
simulation is remote** (Modal for CPU rollouts; Nebius/HF for GPU RL).
Local = observation/action contract tests, paper drafting, config review.

- **Remote:** domain-randomized building rollouts at scale, policy training
  (SAC/PPO-class), held-out building eval suites, checkpoint storage.
- **Local OK:** the Clawdy Prove-loop eval harness on a handful of buildings,
  observation-space sanity checks, OpenReview draft.
- The 9h offline notebook constraint means the *submission* artifact must be
  a small checkpoint + vendored weights — train big remotely, ship small.
- Modal volumes for building-config corpora + trained checkpoints.

## Publication phases (competition-IP boundary)

This comp is unusual: the **paper track is itself a publication venue**
(OpenReview, method/novelty judged). Disclosure timing splits cleanly.

| Phase | Public | Private/local |
|---|---|---|
| **During comp** | Nothing method-revealing in public channels; the OpenReview submission IS the intended disclosure and its deadline is Jan 15 | Trained checkpoints, domain-randomization curricula, held-out building splits, reward-weighting choices |
| **At submission** | Notebook (≤9h, offline) + paper — both required for full prize consideration; the paper describes method, not weights | Checkpoint files go in the Kaggle dataset, not the repo |
| **Post-comp** | The certificate-gated domain-randomization module is clawdy's evolution payoff — publishable research artifact | Nothing |

Note: NeurIPS submissions are double-blind-ish in spirit — don't publicly
discuss the method on Kaggle forums or socials in a way that de-anonymizes
the paper before its deadline.

## Evolution

Clawdy's arena gains a building-HVAC domain — its first real-world control
use case beyond games. The certificate ladder generalizes from "certified
playable world" to "certified valid building config," and the curriculum
horizons get a sustainability-control storyline.
