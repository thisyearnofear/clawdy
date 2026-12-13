# CLAY Hackathon III — Clawdy Implementation Plan

> Status: **active build — canonical mainnet proof verified** (December 13, 2026).
> Product authority remains [HACKATHON.md](HACKATHON.md). This file is the execution contract for the CLAY Hackathon III entry and the baseline for the post-event review.
> Event page: <https://hackathon.lofitheyeti.com>
> Form-ready copy: [CLAY_SUBMISSION_COPY.md](CLAY_SUBMISSION_COPY.md)

## Decision and authority

The owner approved entering CLAY Hackathon III with Clawdy and approved the narrow evidence-layer direction described here. This is not permission to revive the retired wallet, auction, lease, token, or financial-agent product.

The entry thesis is:

> **Clawdy: a verifiable agent-training league.** Coach an agent in plain English, train real weights, watch the frozen brain compete without help, then publish a replayable evidence pack stored on Walrus and hash-anchored on Sui.

The chain is proof infrastructure underneath the existing league. It is not the game economy, not a payment rail, and not the player-facing headline.

## Facts and open rule questions

Publicly verified event facts:

- Organizer social posts say submissions close **December 31**; the exact timezone is not clearly published. The current event page does not publish a detailed rulebook or deadline.
- Prizes: **$1,500 / $700 / $250**.
- Publicized lanes: mini-game featuring Lofi, AI product, or free entry. The submission form apparently has no separate track selector.
- Required submission items: project title, description, square logo, public GitHub repository, and a 3–5 minute demo video.
- Optional but useful: website, additional docs, and an on-chain Package ID.
- Solo or team entries are allowed.

Open questions for the organizers:

1. Are pre-existing projects eligible if the work built during the hackathon window is substantial and clearly disclosed?
2. Are testnet Package IDs acceptable, or is mainnet preferred?
3. Is there an official Lofi brand kit, or should AI-track entries use original art?
4. What timezone is the December 31 deadline?

Proceed under conservative assumptions while waiting for answers: disclose all pre-existing work, submit early, use original art unless permission is explicit, and do not depend on a second entry.

Recorded conservative assumptions as of December 13:

- Pre-existing work is treated as eligible only because the in-window proof layer, guided first-loop work, verifier, mobile fixes, documentation, and demo are substantial and explicitly separated in the submission copy.
- Mainnet is the safest reading of chain preference, so the canonical package and proof use Sui mainnet rather than relying on testnet acceptance.
- No Lofi likeness or brand asset is used; Clawdy's original mark and product UI carry the entry.
- The exact deadline timezone is treated as unknown, so the submission target is early enough that the ambiguity is operationally irrelevant.

## Decision status

| Decision | Status |
| --- | --- |
| Enter CLAY III with Clawdy | **Approved** |
| Sui/Walrus used only as an evidence/proof layer | **Approved boundary** |
| No wallet onboarding, chain selector, token reward, payment, auction, lease, or financial role | **Binding non-goal** |
| Mainnet package/proof publication | **Approved within a small bounded publisher budget**; first canonical proof published and verified December 13 |
| Self-service guest proof publication | **Live with per-browser/global caps and a low-balance publisher key** |
| Lofi character/brand use | **Do not use unless organizer permission/brand kit is confirmed**; use an original frost motif if a cosmetic pass earns time |

## Why this shape

The Victoria VR post-mortem found that Clawdy's validation-first architecture was not unique enough by itself. Winning entries put creation in the judge's hands, produced a magic moment quickly, looked polished, framed a broad capability, and kept scope narrow. Proof discipline was table stakes, not the winning edge.

The CLAY entry therefore has two inseparable halves:

1. **First-minute product magic:** the judge types or edits a doctrine, approves measured lessons, trains real weights, and sees behavior change in one short session.
2. **Portable evidence:** the resulting brain can be published as an evidence pack whose bytes live on Walrus and whose hash is anchored on Sui.

If only the chain layer ships, this is a deep niche demo with a decorative receipt. If only the guided loop ships, it is a good game but weakly Sui-native. Both are required for a competitive entry.

## Binding product boundary

### Allowed for this entry

- Server-side publication of explicit, public evidence packs.
- Walrus storage for those packs.
- A minimal Sui Move proof registry.
- Public proof verification pages and CLI verification.
- A publish ceremony and league/event surfaces that use the proof artifacts.
- Optional original frost-themed presentation polish after the core loop is complete.

### Still forbidden

- Wallet connection as onboarding or a requirement to play, coach, train, or compete.
- Chain selection UI or chain-specific gameplay.
- Token rewards, payments, auctions, leases, vehicle rentals, or financial-provider roles.
- NFT badges as the core feature.
- Full onchain game state or an onchain leaderboard as the primary product.
- Hidden evaluation seeds, private held-out layouts, raw private coaching notes, emails, account IDs, credentials, or configuration secrets in public immutable artifacts.
- Arbitrary uploaded-code execution.
- Terrain, physics, scoring, collision, or ruleset redesign during this entry.

The game must remain fully playable when chain services are absent or degraded. Chain failure can degrade proof publication, never the core Clash → Coach → Train → Prove loop.

## Target judge journey

```text
Arrive
→ watch or scrub a generated practice run
→ type or edit a doctrine in plain English
→ approve a few measured lessons
→ train real weights
→ see before/after behavior
→ publish proof
→ server runs a public certification match
→ evidence pack goes to Walrus
→ pack hash anchors on Sui
→ proof page verifies it
```

No wallet and no chain vocabulary belong at the front door.

## Workstream A — guided first loop and judge-as-creator

This is existing product roadmap work (U2 in [LEAGUE_PLAN.md](LEAGUE_PLAN.md)), compressed for the hackathon.

### Build

- Generate the first practice episode at runtime from the deterministic sim; do not ship a canned recording as an asset.
- Prompt exactly one coaching action before expanding into the normal workbench.
- Make doctrine input the protagonist: “What kind of rover did you try to raise?”
- Provide editable example doctrines, while preserving free text:
  - “Hug the low road and grab everything, but bank before the flood.”
  - “Play cautiously, stay dry, and never risk the cargo.”
  - “Race the rival to every core, even if it costs battery.”
- Keep the LLM translator optional. `heuristicDoctrine` remains the local fallback; a 503 must never dead-end the surface.
- Keep every generated lesson tied to a real recorded tick and legal action, with measured rollout deltas and hard vetoes intact.
- After Train, lead with the outcome-first comparison and the existing lesson-card evidence.
- Introduce Prove after the first successful Train, without forcing it as the only next action.

### Product guardrails

- Do not add another upfront door or tutorial maze.
- Do not change arena physics, scoring, scenario splits, trainer settings, or evaluation pins.
- Keep monotonic disclosure: a returning player never loses an unlocked surface.
- Extend funnel instrumentation for first Train, proof publication, proof viewed, and replay shared.

### Acceptance

- Under the existing first-loop playtest script, 2 of 3 fresh players finish Clash → Replay/Coach → Train → Prove unaided.
- A fresh player reaches a visible/measured behavior comparison in one short session.
- No locked state reads as “broken” in playtesting.
- Desktop and a 390px-class mobile layout are browser-verified.

## Workstream B — Champion Proof Packs

The proof pack is the Sui/Walrus centerpiece. It must be a real evidence artifact, not a decorative hash of marketing copy.

### Publication flow

1. The player explicitly chooses **Publish proof** after training.
2. The server validates the checkpoint using the existing checkpoint parser.
3. The server runs a deterministic two-side certification match against a public house benchmark brain.
4. The certification uses a dedicated public scenario or public seed, never hidden ladder/evaluation variants.
5. The server canonicalizes an evidence pack.
6. The evidence pack is stored on Walrus.
7. Its strong digest is anchored on Sui through the CLAWDY proof package.
8. Convex records status and identifiers as an index/cache only.
9. The UI marks the proof live only after the Walrus bytes are retrievable and the chain transaction/object is confirmed.

### `clawdy-proof-pack.v1` content

One canonical JSON blob is the initial format. Compression or Walrus quilts are later optimizations only if cost or size demands them.

```text
manifest
├─ artifact schema/version
├─ canonicalization version
├─ git commit or release tag
├─ rules/controller/physics/collider versions
├─ subject checkpoint metadata
├─ opponent/house benchmark metadata
├─ public certification scenario reference
├─ result summary
├─ recording hashes
├─ training lineage summary
│  ├─ parent checkpoint id/hash
│  ├─ approved example count + hashes
│  └─ doctrine provenance name/hash, if any
├─ attestation boundary / disclaimers
└─ timestamps/network/publication identity

embedded evidence
├─ subject checkpoint JSON
├─ house benchmark checkpoint JSON or reference identifier
├─ side-0 recording
├─ side-1 recording
└─ verification instructions
```

### Digest rules

The existing `weightsHash` remains a compatibility fingerprint. It is explicitly not cryptographic and must not be treated as the proof identity.

Add and use strong digests:

- `checkpointSha256` over canonical checkpoint bytes;
- `canonicalPackSha256` over the canonical evidence-pack JSON as a logical pack digest;
- `artifactSha256` over the exact stored artifact bytes;
- `recordingSha256[]` over canonical recording bytes;
- `manifestSha256` if the manifest is separable from embedded evidence.

Replay checkpoints make the canonical JSON repetitive. The public artifact is therefore gzip-compressed canonical JSON (`gzip+json-v1`); raw canonical JSON remains a legacy read path for early test artifacts. Compression is transport encoding, not a change to the inner proof schema. The Move anchor uses `artifactSha256` over the exact Walrus bytes, not the legacy `weightsHash` and not a re-serialization-dependent JSON digest.

### Privacy rules

Proof packs may include display names, brain names, checkpoint artifacts, public certification data, hashes, counts, and public replay evidence.

Proof packs must not include:

- GitHub user IDs, emails, or account identifiers;
- raw coaching notes by default;
- hidden evaluation seeds or private held-out layouts;
- private replay capability slugs unless intentionally published;
- secrets or server configuration.

Player-facing copy before publication:

> This proof pack is public. It publishes your brain artifact, certification result, replay evidence, and public lineage metadata.

## Workstream C — independent verifier

This is what turns the chain anchor into a credible technical contribution.

### CLI

Add:

```bash
npm run proof:verify -- <walrus-blob-id>
```

Target output shape:

```text
pack sha256: PASS
subject checkpoint sha256: PASS
side 0 replay: PASS — 0 divergences
side 1 replay: PASS — 0 divergences
policy decisions reproduced: PASS
aggregate result reproduced: PASS
sui anchor hash matches pack: PASS
overall: PASS
```

### Verification tiers

1. Download Walrus bytes and recompute `artifactSha256`; then decode `gzip+json-v1` bytes into the canonical proof JSON.
2. Validate checkpoint schema and recompute `checkpointSha256` and the logical `canonicalPackSha256`.
3. Re-simulate recordings with the pinned rules and confirm zero divergence.
4. If feasible, re-run the checkpoint through `ArenaRunner` and confirm the policy reproduces the recorded actions/result, not merely that the action log is internally consistent.
5. Read the Sui anchor object/event and compare the digest.

If tier 4 is not implemented and passing, remove “policy decisions reproduced” from product and submission copy. Do not imply it.

### Required tests

- Flipping one weight fails verification.
- Changing one action batch fails verification.
- Changing the result summary fails verification.
- Malformed checkpoints are rejected.
- Hidden/non-public evaluation scenarios are rejected from public proof packs.
- Canonical serialization is stable regardless of input object key order.

## Workstream D — Sui/Walrus publication architecture

### Backend placement

Preferred owner: `convex/proofs.ts` in the Node runtime, because checkpoint validation, terrain hash checks, deterministic match execution, and replay verification already live beside the league backend.

Day-one spike requirement: confirm whether `@mysten/walrus` and its WASM path can deploy in a Convex Node action. Fallback order:

1. Convex action — preferred if packaging works.
2. Next.js server route — acceptable fallback; keep Walrus packages external if required by the bundler.
3. Operator script — emergency fallback for canonical demo proofs only; not sufficient as the user-facing feature.

### State machine

Model proof publication as durable work, not a single fire-and-forget request:

```text
queued
→ certifying match
→ uploading evidence
→ anchoring on Sui
→ live
```

with explicit `failed` and retryable states.

Rules:

- Convex is an index/cache, not the source of truth.
- Walrus is the artifact store.
- Sui is the hash anchor.
- Never mark a proof live before both artifact retrievability and chain confirmation.
- If Walrus succeeds and anchoring fails, surface `walrus-only` honestly and retry anchoring.
- Use the Walrus upload relay; direct storage-node fan-out is too request-heavy for a serverless/action environment.
- Store resumable upload state where the SDK supports it.
- Sweep stuck jobs the way the Forge sweep rescues stranded generation jobs.

### Abuse controls

Because a backend wallet pays storage/gas:

- dedicated low-balance Clawdy publisher key; never reuse another project's key;
- per-guest/IP/account rate limits;
- global daily publication cap;
- checkpoint and evidence-pack size caps;
- one active proof job per guest/account;
- small wallet balance so maximum loss is bounded;
- optional invite code if public abuse appears.

No key, private key material, or secret endpoint belongs in the repository, client bundle, proof pack, video, screenshots, or submission text.

## Workstream E — minimal Move package

Create `move/clawdy-proof` as a deliberately small registry.

Target shape:

```move
AgentProof {
  artifact_sha256,
  checkpoint_sha256,
  weights_hash,
  walrus_blob_id,
  schema_version,
  publisher,
  created_at_ms
}
```

`anchor_proof` should:

- create an immutable/frozen proof object;
- emit a `ProofAnchored` event;
- store only minimal metadata on-chain;
- leave full evidence in Walrus.

Do not build token economics, badge ownership, user claims, scoring logic, or a full onchain leaderboard in this package.

## Network plan

Development uses Sui/Walrus testnet. Final canonical judge artifacts should use mainnet only if the owner explicitly approves the cost after a dry-run.

Reason: Walrus testnet is explicitly non-durable and can be wiped. Mainnet requires SUI for gas and WAL for storage, and there is no public unauthenticated mainnet publisher. Use the TypeScript SDK with the public upload relay rather than exposing a publisher service.

Recommended operating posture:

1. Prove the entire pipeline on testnet first.
2. Run a mainnet cost dry-run.
3. Present the exact expected cost to the owner.
4. Only after explicit approval, fund a dedicated low-balance key and publish the canonical judge/demo artifacts.
5. Label every proof surface accurately as mainnet, testnet, local, or unpublished.

## Workstream F — league/community surfaces

These are valuable only after A–E are real.

Priority order:

1. **Publish ceremony** — brain name, checkpoint digest, certification opponent, proof status, “view proof”, and suggested challenge.
2. **Spectate-to-play** — shared replay pages gain a clear “Train your own brain” path.
3. **Flurry League host board** — minimal event/private pool or host view: standings, live pairings, recent replays, proof links.
4. **Community activation** — create a `FLURRY`/`CLAY-FLURRY` event and invite real Lofi community players. House brains must be labeled as house brains; never invent player counts.

Defer heartbeat, replay-library polish, settings drawer, and event administration unless the proof and guided-loop work is complete early.

## Proposed file map

Names are proposed ownership boundaries, not permission to create parallel engines:

| Area | Proposed files |
| --- | --- |
| Canonical proof schema/hashing | `services/agentProof.ts` + tests |
| Evidence-pack assembly | `services/proofPack.ts` + tests |
| Replay/policy verification | `services/proofVerification.ts` + tests |
| CLI verifier | `scripts/verify-proof.ts`; expose as `npm run proof:verify` |
| Convex state machine | `convex/proofs.ts`, additive rows in `convex/schema.ts` |
| Walrus/Sui server client | `services/suiProofPublication.ts` or route-local server module |
| Player proof surface | small proof/ceremony component mounted through existing workbench disclosure flags |
| Public verification route | `app/proof/[id]/page.tsx` plus focused components |
| Move package | `move/clawdy-proof/` |
| Event/host surfaces | follow U1/U3 ownership in [LEAGUE_PLAN.md](LEAGUE_PLAN.md) |
| Submission/evidence docs | this file plus final README/submission updates |

Before writing Next.js route code, read the installed Next 16 documentation required by the repository environment rather than relying on training-memory conventions.

## Scope cuts

Cut in this order when time pressure appears:

1. Frost/Lofi cosmetic pass.
2. Event join codes/private pools and host board.
3. Heartbeat/replay library/settings drawer.
4. Quilt/compression optimization.
5. Self-service guest proofs, keeping prepared canonical judge proofs.
6. Publish ceremony polish, but not the proof page or verifier.

Do not cut:

- claim honesty;
- privacy rules;
- hidden-evaluation protection;
- eval-gate integrity;
- the difference between testnet, mainnet, local, and mock states;
- the core guided training loop.

## Three-week execution schedule

Dates are planning targets, not promises; the hard requirement is to submit early enough to leave buffer before December 31.

### Phase 0 — gates and technical spike: Days 0–2

- Record owner approval/boundary in this file.
- Ask the organizer questions.
- Install/validate Sui and Walrus tooling; neither CLI is installed on the current machine as of December 10.
- Spike minimal Move build, Walrus testnet write/read, and Convex packaging.
- Implement pure proof-pack schema/canonical hashing locally.
- Decide whether self-service guest proofs are feature-enabled or only prepared canonical proofs are shown.

Exit gate: one testnet blob written/read and one local proof pack verified, or adjust architecture immediately.

### Phase 1 — first-minute product magic: Days 2–7

- Implement the guided first loop.
- Elevate doctrine input and editable examples.
- Tighten Train progress and behavior-comparison presentation.
- Browser-verify desktop and mobile.
- Extend funnel events.

Exit gate: a fresh player creates a measurable behavior change in one short session without developer explanation.

### Phase 2 — proof pipeline end-to-end: Days 3–10

- Implement certification match.
- Implement evidence-pack generation.
- Implement publication state machine.
- Deploy Move registry to testnet.
- Implement public proof page.
- Implement CLI verifier.
- Add tamper/privacy/schema tests.
- Deploy to production behind conservative caps.

Exit gate: one real production proof pack is stored on Walrus, anchored on testnet, and independently verified.

### Phase 3 — league/community and chain hardening: Days 8–14

- Publish ceremony.
- Spectate-to-play CTA.
- Minimal host board/event pool.
- Seed labeled house brains.
- Run mainnet cost dry-run and seek explicit owner approval.
- If approved, deploy mainnet package and publish canonical judge proof.
- Perform small-balance/rate-limit operational checks.
- Visual polish for capture; no gameplay-rule changes.

Exit gate: public host/proof surfaces work, the canonical artifact verifies, and gameplay remains fully usable when chain services are unavailable.

### Phase 4 — freeze, QA, video, submission: Days 14–18

Freeze features, then run:

```bash
npm run lint
npm test
npm run eval:gate
npm run build
```

Also complete Convex tests/deploy checks and real-browser desktop/mobile QA. Confirm the eval gate still reproduces pin `53f3d95c3d9b` and that no claims exceed it.

Submission production work:

- record the 3–5 minute demo on production;
- produce the square logo;
- finalize title, description, README, and proof links;
- record package ID/network;
- document pre-existing versus in-window work;
- submit by approximately December 28–29, leaving the final days as buffer.

## Demo video shape

Target roughly four minutes:

| Time | Beat |
| --- | --- |
| 0:00–0:20 | Hook: “I typed a personality into a machine — here is the receipt.” Live arena, no wallet. |
| 0:20–1:25 | Judge-as-creator: type/edit doctrine, approve measured lessons, train real weights. |
| 1:25–2:05 | Before/after behavior and hands-off frozen-brain test; coaching lock is visible. |
| 2:05–2:50 | Publish proof; certification match; Walrus write; Sui anchor. |
| 2:50–3:35 | Proof page and verifier output; explain exactly what is and is not proven. |
| 3:35–4:10 | Flurry League/host board, replay sharing, broader agent-evidence thesis. |

Use prepared fallback captures for chain finality, but record the product path live on production. Captions should carry the story for muted viewing.

## Submission claim language

Use language like:

> Clawdy is an agent-training league where you never drive the rover — you coach it in plain English. Approved lessons become real weight updates; then coaching locks and the frozen brain competes alone. For CLAY III, Clawdy adds Champion Proof Packs: checkpoint lineage, a public certification match, replay files, and evaluation evidence stored on Walrus and hash-anchored on Sui. Anyone can inspect the proof page or run the verifier to re-simulate the evidence and check that the artifact was not altered. No wallet is required to play.

Do not say:

- zkML or trustless training proof;
- the chain proves the training computation;
- hidden evaluation results are independently reproducible when their raw seeds/scenarios are not public;
- wallet/NFT/token functionality exists;
- testnet artifacts are mainnet artifacts;
- a mock/local artifact is anchored.

## Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Walrus testnet wipe or expiry | Develop on testnet; seek approval for canonical mainnet artifacts; label network/expiry honestly. |
| Convex cannot package Walrus/WASM | Day-one spike; fall back to Next route or operator script only for canonical proofs. |
| Convex action timeout during upload | Use upload relay, small artifact, resumable state machine, sweep/retry. |
| Public endpoint abuse drains wallet | Dedicated low-balance key, rate limits, global caps, optional invite code, size caps. |
| Mainnet cost uncertainty | Dry-run first; no real-money write without explicit owner approval. |
| Hidden evaluation leakage | Dedicated public certification scenario; schema test rejects hidden splits/seeds in public packs. |
| Privacy leakage through immutable artifacts | Publish hashes/counts and public replay data; exclude raw notes/account identifiers by default. |
| Proof claims overreach | Verification tiers and copy are explicit; unimplemented tiers are removed from claims. |
| Guided loop remains too slow | Fast runtime-generated practice episode, minimal approvals, rehearsed example doctrines, playtest pass bar. |
| Chain outage degrades demo | Core gameplay independent; prepared canonical proof links and fallback captures. |
| Scope creep | Cut order above; no terrain/rules/physics changes. |
| Toolchain/disk constraints | Check download sizes before installing large CLIs or Docker images; prefer prebuilt/targeted downloads. |

## Organizer message to send

```text
Hi — I’m entering CLAY III with an existing open-source project, Clawdy.
The core AI-training game predates the hackathon, but the Sui/Walrus proof
layer, certification verifier, league/event surfaces, and demo work are being
built during the hackathon window and will be clearly disclosed. Is that
eligible?

Also:
1. Are testnet Package IDs acceptable, or do you prefer mainnet?
2. Is there an official Lofi brand kit, or should AI-track entries use original art?
3. What timezone is the Dec 31 deadline?
```

## Build evidence log

Fill this in as work lands. Keep it factual; links and commit hashes beat memory.

| Date | Work | Commit/tag | Verification | Notes |
| --- | --- | --- | --- | --- |
| 2026-12-10 | Plan written | — | Documentation-only | Build not started |
| 2026-12-12 | Canonical proof-pack schema, checkpoint/recording digests, publication-safety validation, independent verifier, and `proof:create`/`proof:verify` CLIs | uncommitted working tree | Focused proof tests passed; tamper fixtures fail verification | Training correctness is explicitly not claimed |
| 2026-12-12 | Walrus testnet connectivity spike with plain HTTP helper | uncommitted working tree | 44-byte payload stored and read back; blob id `PHnPkec2WyZhrkcpmvTPpKsmLOAxRk87rOyoVT_eOaU`; object `0x8788423c53360df6efbdb44c268f71c78d1ce7a0e88d05b7e2ef84ca160f5810`; end epoch 608 | Connectivity only; not a proof-pack upload and no Sui anchor |
| 2026-12-12 | Guided first coaching loop implemented | uncommitted working tree | Real-browser desktop loop completed through doctrine → approve → train → comparison; mobile verified through training start; focused state-machine tests passed | Practice recording is generated at runtime in the coaching worker, not shipped canned evidence |
| 2026-12-13 | First-run integration conflicts fixed | uncommitted working tree | Fresh browser boots open the generated guided review; strict-mode double-generation is single-flighted; guide no longer competes with legacy Clash autostart; sticky control bar no longer covers the final CTA in the checked layouts | Desktop completion was re-verified after the layout fix; mobile completion still needs a final end-to-end pass |
| 2026-12-13 | Move proof registry compile check | uncommitted working tree | `sui move build` passed cleanly for `move/clawdy-proof` | No package publication or anchor transaction yet |
| 2026-12-13 | Daytona sandbox regression checkpoint | uncommitted working tree in `clawdy-clay` (`sbx_2tkmAFJNLaXsu82qUyBkM7-us-east-ash-1`) | `npm test`: 92 files / 883 tests passed; `npm run lint`: 0 errors, 6 warnings; `npx tsc --noEmit`: passed; `npm run build`: passed; `npm run eval:gate`: PASS with pin `53f3d95c3d9b` | Heavy verification moved off the owner's constrained Mac; no `.env*` secrets copied to the sandbox |
| 2026-12-13 | Local proof-pack CLI checkpoint | uncommitted working tree in Daytona | `npm run proof:create -- /tmp/clawdy-proof.json` wrote a 1,783,973-byte canonical pack; `npm run proof:verify -- /tmp/clawdy-proof.json` passed artifact, checkpoint, replay, policy-reproduction, and result checks | Canonical pack SHA-256 for this starter fixture: `f0e3f7d0dc5d719bfa6db854a31001874830824f068cb4dfd31c33a8b04dec69`; certification starter 6 vs base 2 |
| 2026-12-13 | Gzip artifact encoding and digest semantics landed | uncommitted working tree in Daytona | Artifact bytes compressed from 1,783,973 canonical JSON bytes to 92,611 gzip bytes; verification passed all 13 pack checks | `artifactSha256` is the exact stored-byte digest anchored on Sui; `canonicalPackSha256` remains the logical inner JSON digest |
| 2026-12-13 | First signed Walrus relay upload and Sui testnet anchor | uncommitted working tree in Daytona | CLI verifier passed artifact bytes, schema, checkpoint/recording digests, both replay simulations, both frozen-policy reproductions, aggregate result, and the independent Sui object readback | artifact `8afb4bab40f758cada6342828e86e6fe42747cadb44676cef4679ebbd39c39b5`; Walrus blob `r7XahE3xEhTTtilZ2aSW8PuEBEhK5120f3DKLg35tNY` (object `0xc9b5e8156c51b91dbe059acf31075bd5c7a6da9d8c10048d7f4369411f87d1da`, end epoch 612); package `0xfbb6f358168a17a0613fb5a069e12db4cf0f99526423acee2b1dad02e14f75a1`; tx `tAsjpuoFu16aotXze6bxi7jie9oQowq8BPnCVsugGYM`; proof object `0x97d6d9b0e4541a0c326977f46e4c476e77b19c0be72eb9ec750651efec38b2b6` |
| 2026-12-13 | Convex proof-publication state machine hardened | uncommitted working tree in Daytona | `convex/__tests__/proofs.test.ts`: 6 tests passed, covering public metadata redaction, per-owner/global caps, sweep timeout/restart, terminal-state protection, and lease takeover/expiry | Jobs use lease id + expiry around paid Walrus/Sui work; public queries do not expose checkpoint JSON, owner keys, cost internals, or upload resume state |
| 2026-12-13 | Server-paid proof validated on a local Convex backend | uncommitted working tree in Daytona | Browser-independent action smoke reached `live`; CLI verifier then passed the artifact and Sui anchor | proof `jk70RUuOiUnj`; artifact `333488bc183a1be8f95f407df547d2bd26ef6fb236dc73f37d6d90ca4eb75fa3`; blob `3Xb-xNd9DOS8Ey3pJdtk1xRuDeknCDy6ZxsEYVQthDg`; proof object `0x43bedf379ee5db1aca532a9362b0c2f6b80d9593fdc5a49f15e675e047cf9a71`; tx `F9rATEnKTpnxNdqYW3WhwoSVmL2tAdLYiRWsZnhKcDKZ` |
| 2026-12-13 | Publish ceremony and public proof UI browser-verified | uncommitted working tree in Daytona | Fresh desktop browser completed guided doctrine → approve 3 lessons → train → comparison → publish → `Open proof` → `VERIFIED`; mobile 390px proof page verified with no horizontal overflow | Browser-created trained checkpoint proof `IFXWRdKzFvTK`; artifact `4c5ee4a552b723e21a6666e437f5c9ba22411650747f25e28aa74e88f4883d73`; blob `1TAEjdnp93WPgQ3Lb76vIZiY5jaDGpLhZCU187i7Mvg`; proof object `0xddbed777b01faff24c7e733e4b7873d22a0015d1da85f8f6d6f2eb302e71c5cf`; tx `M5HXpZBDCTHUV821ymNo7NrfmU6T9LtbEqBXwqUH18H` |
| 2026-12-13 | Convex production deployment and server-paid prod validation | `ccdd1db` | `CONVEX_DEPLOYMENT=prod:accomplished-capybara-638 npx convex deploy --yes --typecheck=disable` succeeded; prod `proofs:availability` reports configured/testnet; a prod action smoke reached `live`; independent CLI verification passed | prod proof `l2apImaIwX-h`; artifact `74128b7f6425c67ac5b8550482080f399742acf7a4580a9ec510b9502571dcfe`; blob `Ofjz_nrjb0bk56EhXwbHat988dz_7y51YX0fFhfEx2k` (object `0xb4527f1902d14fddc749bec1e591c390e514b0f9f2b9599b2dc7e91b8f0d1530`, end epoch 612); proof object `0xc740bf866f220a6325448605df871fd4c22bc17ebfbc782e2b7fa8b2559760b4`; tx `FvF4y7XJQSn7jyvb2toPMBdo2Tuvk4rAPR7wSwKcXr1b` |
| 2026-12-13 | Final regression checkpoint after proof integration | `ccdd1db` | `npm test`: 96 files / 903 tests passed; `npm run lint`: 0 errors, 6 warnings; `npm run build`: passed; `npm run eval:gate`: PASS with pin `53f3d95c3d9b`; TypeScript passed during build | Sandbox needed `ca-certificates` installed before the anonymous local Convex backend could start; production frontend/Vercel redeploy remains separate |
| 2026-12-13 | Production frontend deployed and full desktop judge path verified | `ccdd1db` | GitHub `main` pushed; Vercel status success; fresh production browser completed guided doctrine → approve 3 lessons → train → comparison → publish → `Open proof` → `VERIFIED`; independent CLI verifier passed artifact/replay/policy/result/Sui checks; 390px proof page had `innerWidth=390`, `bodyScrollWidth=390`, no horizontal overflow | production browser proof `U8P1XnA7Lx2E`; artifact `4e7a270f6077643f6d7601a78e7fa063d47b274fa6533d5bc6d25976d24a31b3`; canonical pack `2f959bba1ac8261ea41d55b3288c9e85904a6dcd51f85767def5df5e1950448a`; checkpoint `e645efcf701cdc0f0af3bc5247c06fea855f0299634009fa554712572b6718ed`; blob `uW9h5-7brGbREsQqipRUlvoodgbSfPtHHCvnsUOWmnw` (object `0xb3e2eee84a0b36e188f888bcacaeece6efb47c260586895167a3f627b7920599`, end epoch 612); proof object `0x797c497e9bea847c3f95072967c949e2a2c774310e03d20c9117cc2370158aeb`; tx `A4cT63PH43nTpPbqm7wpuYZTkN2aNkzzksTKrzV4L35o` |
| 2026-12-13 | Shared-replay conversion and first-boot race fixed | `77131d3` | New pure autostart predicate test passed; `npm test` 96 files / 904 tests passed; production build passed; Vercel deployment `FEV7xU6Njpdu2sLW4ZatGkX7xL4k` succeeded; production proof page `U8P1XnA7Lx2E` still renders `VERIFIED` | Shared-replay boots no longer race the first-Clash autostart; explicit replay opens pause a live local run before review; shared replay panel now has a “Train your own brain” conversion action |
| 2026-12-13 | Offline/degraded-service gameplay check | `77131d3` plus local dev configuration | Sandbox-hosted dev build booted with `NEXT_PUBLIC_CONVEX_URL` empty; fresh browser completed doctrine → 3 approvals → train → comparison, then started a live Clash and advanced to tick 121 with score 2–0; no browser errors beyond known library warnings | Proof card correctly reported “Convex is offline in this build, so proof publication is unavailable”; gameplay, training, comparison, and live simulation remained local-first |
| 2026-12-13 | Mainnet Walrus/Sui cost measured and publisher funded | `3e333d8` | 96,602-byte/3-epoch quote: 35,319,375 WAL base units (`0.035319375` WAL); mainnet anchor dry-run after deployment: 3,862,000 mist; publisher funding verified on-chain | Publisher `0x9921eed4d357ad088405dff353e8df5abc3c7f2fb36705caac0d4b85d570e680` received 1 WAL and 1.25 SUI total after a corrected gas estimate; initial 0.5 SUI estimate was insufficient because package publication cost measured about 1.04 SUI |
| 2026-12-13 | Mainnet proof registry deployed and validated | `3e333d8` | Publish tx `5QhZFNJdUewbh5aPcgbyKvDag3Wd3gqexk9A8z5Kp246` succeeded; package object is immutable/version 1; `anchor_proof` metadata reads back on mainnet; post-publish balance 0.210437802 SUI + 1 WAL | mainnet package `0x25207be9b7a3814e018c5fbb608dd83374de49faad0b2bdfdaa2740c46c979c7`; upgrade cap `0x059f4e1c24e0a4cc82f89ffb5188f250c51b80c0d8761cfbc6e364896ae5da58` is owned by the operator funding wallet `0xd125bd40c0090265b29828b0692b6a5e999223dc3146f19ec48eb843c6703bd1`, not the hot publisher key; publication gas 1,039,562,396 mist |
| 2026-12-13 | Production Convex switched to mainnet | `3bf9c4f` | `proofs:availability` returned configured/mainnet with the deployed package; `PROOF_PUBLICATION_MAX_WAL_COST=40000000` and `PROOF_PUBLICATION_MAX_UPLOAD_TIP_MIST=5000000` set server-side | First mainnet attempt `Ums0MCztd9cW` failed before any Walrus/Sui write because the relay required a 2,579,480-mist tip while the cap was 1,000,000; no blob or anchor was created |
| 2026-12-13 | First canonical mainnet proof published from production | `a430b98` | Fresh production browser completed guided doctrine → approve 3 lessons → train → publish → live; proof page rendered `VERIFIED`; independent CLI verification passed artifact bytes, schema, checkpoint/recording digests, both replay simulations, both frozen-policy reproductions, result, and Sui object readback | proof `a0wTdHPS6Fa-`; artifact `56aac255eb0ab909b3a3472454c24bafecfde3f5520daa0054beae02aaffda85`; canonical pack `8b63dd0215308109bc0f8b772be4631810e0802dc2052c185afb26919132949c`; checkpoint `cc0803d3a5e26c69b6ee30f3c9be6a9530cf6c20bdf08c8601930bd3d0c920d0`; blob `c9Cwyn4S5cfqJ4osOMGFD6BI8t94lq6GPSK_LE3A-zA` (object `0x81bde935fde3e340e33f871bcbe132126dd7f5e5f3317ccaaa4cc043c49fa756`, end epoch 48); proof object `0xa1dc7bfb3232c2bab33cdfe6d338e5e6da05fe57c1507b3c4123672b46ed77e5`; tx `57cguu7csb7jkQRke5DPP9QuQdgQapB6hoLg66KAN3iH` |
| 2026-12-13 | Mainnet publisher spend measured | `a430b98` | Balance changed from 210,437,802 mist + 1,000,000,000 WAL base units after package publication to 201,778,649 mist + 964,680,625 WAL base units after the proof | Actual first-proof spend: 8,659,153 mist (`0.008659153` SUI) + 35,319,375 WAL base units (`0.035319375` WAL); WAL matched the preflight quote exactly, SUI includes relay/register/certify/anchor effects |
| 2026-12-13 | Production mobile proof path verified | `f03f917` | 390px production browser completed guided doctrine → approve 3 lessons → train; after reload the trained brain still showed the publish card without ephemeral comparison state; Vercel deployment `3Kvyjdwaxh5XTCqm2oAMndKYXh5H` succeeded; canonical proof page rendered `VERIFIED` with `innerWidth=390`, `bodyScrollWidth=390`, no horizontal overflow | Root mobile obstruction was `.stageEnter` retaining an identity transform and making `position:fixed` controls relative to the stage rather than the viewport; after the fix the control bar bottom was exactly 844px and the publish button had 112px clearance |
| 2026-12-13 | 3–5 minute demo video produced and uploaded | `c462605` | HyperFrames check passed with 0 errors; rendered 1920×1080/30fps H.264+AAC at 3m21s; hook, guided loop, comparison, proof page, verifier card, evidence chain, boundary card, and end card frame-QC passed; YouTube playback page verified as unlisted with correct title and 3:21 duration | demo video https://youtu.be/1xw-kWYm89E; MP4 SHA-256 `19af6f13b69a7968890492d1355ca38c02f89e8b0ffe8a25cd7146309e4d9520`; integrated music loudness -20.2 LUFS; the comparison intentionally shows honest behavior change with a temporary score dip rather than a fake victory |
| 2026-12-13 | Final pre-submission regression | `c462605` | In Daytona: `npm run lint` 0 errors/6 existing warnings; `npm test` 96 files / 904 tests passed; `npm run eval:gate` PASS 16/16 abstract + 8/8 grounded + 16/16 family legs with pin `53f3d95c3d9b`; `npm run build` passed; canonical mainnet `proof:verify` PASS including Sui object readback | Documentation-only commits after `c462605` do not change application code |
| 2026-12-13 | CLAY submission completed | `560454f` | Live submission form returned “Project Submitted! … the Lofi team will be in touch at the email you provided.” | Submitted with owner-provided team/contact details; personal contact values are intentionally not duplicated in this public document. Referral source entered as Twitter. |

## Pre-submission checklist

- [x] Organizer questions drafted; answers or conservative assumptions recorded here.
- [ ] Guided first loop playtested against [PLAYTEST.md](PLAYTEST.md).
- [x] Production proof pack created from a trained checkpoint.
- [x] Walrus bytes publicly retrievable.
- [x] Sui anchor confirmed and Package ID recorded.
- [x] CLI verifier passes canonical proof and fails tampered fixtures.
- [x] Proof page recomputes hashes and labels network/status accurately.
- [x] Privacy scan completed: no raw notes, account IDs, secrets, hidden seeds, or private layouts in pack.
- [x] Core game works with proof services disabled/unconfigured.
- [x] `npm run lint` passes.
- [x] `npm test` passes.
- [x] `npm run eval:gate` reproduces pin `53f3d95c3d9b`.
- [x] `npm run build` passes.
- [x] Desktop browser path verified on production.
- [x] Mobile/390px browser path verified on production.
- [x] 3–5 minute video recorded on production.
- [x] Square logo exported.
- [x] Public GitHub repo current.
- [x] README/submission copy separates pre-existing and in-window work.
- [x] Submission completed early enough to leave deadline buffer.

## Post-event review record

Fill this after judging. Do not rewrite the plan or evidence log to make the outcome look better.

| Field | Record |
| --- | --- |
| Submission timestamp | 2026-12-13 20:59 UTC |
| Final commit/tag | `560454f` at submission time; later documentation commits may record the submission itself |
| Package ID/network | `0x25207be9b7a3814e018c5fbb608dd83374de49faad0b2bdfdaa2740c46c979c7` on Sui mainnet |
| Canonical proof URL/blob/object | https://clawdy.trustfall.xyz/proof/a0wTdHPS6Fa- · blob `c9Cwyn4S5cfqJ4osOMGFD6BI8t94lq6GPSK_LE3A-zA` · object `0xa1dc7bfb3232c2bab33cdfe6d338e5e6da05fe57c1507b3c4123672b46ed77e5` |
| Demo video URL | https://youtu.be/1xw-kWYm89E |
| Outcome | — |
| Judge/organizer feedback | — |
| What actually delighted users/judges | — |
| What was ignored or confusing | — |
| What proof claims held up | — |
| What proof claims were too strong or too complex | — |
| Which built artifacts should remain in the product | — |
| Which hackathon-only surfaces should be retired | — |
| Follow-up product work justified by evidence | — |
| Lessons for the next external opportunity | — |
