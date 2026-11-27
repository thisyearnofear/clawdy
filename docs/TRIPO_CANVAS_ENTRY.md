# Tripo Agentic Canvas — Execution Kit

> Deadline Nov 27, 2026, 23:59 UTC. Hard timebox: 3 hours total, preflight 15 minutes.
> Every decision below applies a Victoria VR post-mortem lesson (see [OPPORTUNITIES.md](OPPORTUNITIES.md#victoria-vr-ai-builder-hackathon-archive)). Read the "why" notes once, then just execute.

## The entry in one sentence

**One sentence in → two production artifacts out: a game-ready textured GLB and a print-ready STL/3MF, in a reusable canvas anyone can duplicate and rerun.**

Why this framing (lesson: impact + generalizability was 55% of the Victoria score): the audience is every game dev, tabletop hobbyist, and 3D-printing user — not "players of our game." The rover is the demo instance; the reusable workflow is the product. Do not mention Clawdy's training league anywhere in the submission. The workflow itself can be named plainly, e.g. **"Text-to-Tabletop: one prompt, game asset + printable miniature."**

## Preflight — 15 minutes, abort gates first

In Tripo Studio, before building anything:

1. **Canvas access:** sign in → Agentic Canvas in the top-left nav exists and opens.
2. **Studio credit balance:** Profile/wallet shows enough for the budget below (~150–250 credits for one clean run + one corrective rerun). Remember: the 18,900 API credits are a **different system** and do not count here.
3. **Export rights:** open any existing model → Export → confirm **GLB** and **STL or 3MF** are both available on your plan. If either is missing, the two-artifact story collapses — abort.
4. **Public sharing:** confirm a canvas can be shared "Anyone with the link."

If any gate fails: record the reason in this file, stop, move to Vast. No sunk-cost escalation.

## The workflow to build (Control mode, not Auto)

Visual quality is a stated judging criterion and demo quality was 25% of the Victoria rubric. Spend the credits on texture quality, not on quantity of assets. **One asset, done beautifully, beats three done adequately.**

**Input descriptor** (copy exactly, or adjust the aesthetic but keep it this specific):

```
A rugged desert-scavenger scout rover miniature, six-wheeled, copper-and-bone
color scheme with weathered patina, sensor mast with a small dish, cargo bed
with strapped crates, chunky silhouette, stylized tabletop-miniature aesthetic,
clean readable shapes
```

Why this input (lesson: visual craft): the patina, the strapped crates, and the sensor mast give the texture pass something to show off. A plain "robot rover" produces a flat colored blob — the exact "flat colored blocks" failure Theras explicitly designed against.

**Node chain:**

1. Text input → **multi-view generation** (if multi-view costs little more than single, prefer it — cleaner geometry input downstream).
2. → **Smart Mesh** (or HD Model if the price difference is small and credits allow).
3. → **Retopology** — target a game budget (~8–15k tris). This is the "production constraints" differentiator.
4. → **Smart UV**.
5. → **Texture/PBR pass** — highest quality tier the budget allows. This is the visual payoff; do not economize here before economizing anywhere else.
6. → **AI mesh repair / printability pass** (fill holes, manifold).
7. → **Fork:** export **GLB** (game) AND export **STL/3MF** (print). The fork is the story — make both exports visible as separate terminal nodes.

If a node result is bad: rerun that node once, adjust the descriptor slightly, never more than one corrective rerun per node.

## While it generates — write the use-case text

Draft (adapt to what actually got built; do not claim anything untrue):

> A reusable workflow that turns one sentence into two production-ready outputs: a textured, retopologized game asset (GLB) and a print-ready miniature (STL/3MF). Text prompt → multi-view generation → Smart Mesh → retopology to a game budget → Smart UV → PBR texturing → mesh repair, then a fork to both export paths. Duplicate the canvas, change the first node's prompt, and rerun it for any miniature, prop, or game asset. Planning is free — you only spend credits when you run it.

Note what this does (lessons applied): the judge is invited to duplicate and rerun it themselves (judge as creator), the reusable-platform framing leads, and the cost-transparency line signals craft.

## Submission checklist

- [ ] Canvas is public: Share → "Anyone with the link" (required, and remember: no private prompts, keys, or anything Clawdy-internal visible — the descriptor above is already public-safe).
- [ ] Both export files actually downloaded and spot-checked: GLB opens in a viewer with textures; STL/3MF is manifold enough to slice.
- [ ] If the final model is weak, judge honestly against the abort gate — a mediocre submission costs nothing to skip since we've already lost nothing. Enter only if geometry is clean and textures sharp.
- [ ] Submit link + name + use case before 23:59 UTC. Aim to be done by 22:30.

## What this leaves behind even if it doesn't place

The exact node chain, credit costs per node, failure modes, and export quality notes get recorded back into [LEAGUE_PLAN.md](LEAGUE_PLAN.md)'s Tripo section — that is the reusable asset-production knowledge the Forge v3 migration will use. That artifact is the real reason for entering.

---

## Outcome — SUBMITTED Nov 27, 2026 ~18:25 UTC (5.5h before deadline)

Submitted under the owner's Tripo Studio profile **thepapajams**. Entry submitted via the official Tally form. Public canvas link:
`https://studio.tripo3d.ai/canvas/share/01a21e0e-41e3-7a2b-947d-fea65e91825c`
Use case: game-dev. One supporting image uploaded (textured PBR rover screenshot). Results expected Dec 2.

### What actually happened vs the plan

- **Exports are subscription-gated** — abort gate 3 (export rights) would have failed had it been properly tested in preflight. It was not testable without a finished model; the paywall only appears at the end. Entry was still valid because **judges inspect the workflow in Canvas, not downloaded files** — but Clawdy did not get the reusable GLB/STL artifact. For any future entry: test export rights on a throwaway model first, before spending credits on the real asset.
- **Node chain as executed:** Generate Image → Multi-view (4 views) → HD Model → Retopology (20k tris) → Retopology pass 2 (baking) → PBR Texture Generation → AI 3D Lab print-repair node present but not executed.
- **Print repair not executed:** the AI 3D Lab step quoted 95 credits (vs 60 remaining) and had drifted from the goal (it wanted to assemble a "miniature world" diorama, not repair the rover mesh). Correctly skipped per the one-rerun discipline.
- **The Canvas agent default-suggests expensive full regenerations.** After the HD model it proposed re-running concept+views+HD from scratch (~45+ credits) even though the model was good. Redirecting it through the main textarea ("proceed directly to retopology") worked and saved the budget. Treat every regeneration proposal as a sales upsell; evaluate the actual artifact first.
- **Credit ledger (actual):** start 200 → −45 multi-view+HD reconstruction (155) → −35 first retopology (120) → −35 second retopology w/ baking (85) → −25 PBR texture generation (60 remaining). Total spend 140 credits on a free-trial balance. Image generation steps appeared free or trial-covered. Retopology was quoted as a 45-credit bundle but charged 35+35 across two passes — watch the per-step deductions, not just the quote.
- **Quality confirmed:** chunky silhouette consistent across 4 views, textured copper patina (screenshots in /tmp/canvas-views.png, /tmp/canvas-textured.png). 20k tris is above Clawdy's ~8k internal budget — acceptable for a hero asset, noted for the Forge migration.
- **Redeem code K8FBC3** was never located in the UI. The share dialog does pay 30 credits/day for sharing and 300 credits per referred signup.
