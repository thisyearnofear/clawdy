# Snapmaker U1 Innovation Fund — Clawdy fallback plan

Owner decision, Dec 14 2026: **SolderSight is the priority Snapmaker submission. Clawdy is a fallback only.** Do not run both as full builds. Activate this file only if the SolderSight benchmark hits an abort gate early enough to leave a credible build window.

The owner does **not** have access to a Snapmaker U1. If this fallback is used, the track is **U1 Hardware Sponsorship**, not Cash Fund.

## 1. Hard truth about the current print pipeline

Clawdy is the only project found in the local portfolio scan with real additive-manufacturing artifacts:

- `scripts/export-print-stl.py` converts non-Draco GLBs into binary STL, walks node transforms, handles quantized accessors, scales output, and reports bounding boxes;
- `public/prints/` contains four generated rover/chassis STL artifacts;
- [PRINT_KIT.md](PRINT_KIT.md) documents regeneration commands and a conservative FDM profile;
- the game already has a user-facing “print your champion” artifact concept.

That is useful groundwork, but it is **not submission-ready**:

- nothing has been test-printed;
- the generated meshes are multi-shell and not guaranteed watertight;
- the exporter writes monochrome STL, not U1 multi-material 3MF;
- there is no color/material segmentation, support strategy validation, Snapmaker Orca project generation, or sliced-file evidence;
- there is no U1-specific feature today;
- the 3D-model-editor/converter lane is already crowded in Phase 2.

Submitting “a game can export an STL” would be weak and would look like a superficial reuse of prior work.

## 2. Only credible fallback thesis

Working title: **ForgePrint U1**.

> A converter and validation workflow that turns AI-generated, texture-first game assets into repaired, material-assigned, U1-ready multi-material print packages.

The fallback must lean into what is distinctive about Clawdy: generated game assets are visually rich but physically hostile. They are often single-textured, multi-shell, non-manifold meshes with loose pieces and no manufacturing intent. The U1 is interesting because four toolheads can turn those assets into rigid/flexible or multi-material objects rather than merely printing a monochrome lump.

The niche is **AI-generated mesh materialization**, not another generic CAD editor or printability checker.

## 3. Competitive positioning

Relevant crowded lanes visible in the current Phase 2 field:

- multicolor/model editors: Melt3D, BrokkrSculpt, Canvas Studio, SimpCADX, Paint3D-style projects;
- color/image conversion: Kromacut, ChromaMatter, Rainbow Spectrum and related tools;
- pre-print inspection: SliceGate and Snapmaker Studio;
- rigid/TPU workflows: Rigidflex, Gripilla and other flexible-material entries.

ForgePrint U1 should not claim to beat those tools generally. Its narrower claim is:

1. ingest AI-generated GLB/STL assets that were never designed for manufacturing;
2. expose shells/components and printability hazards honestly;
3. let the user assign physically meaningful materials to components — initially rigid body + flexible wheels/joints, not automatic full-color reproduction;
4. export a U1/Orca-consumable print package;
5. validate as far as possible through slicing, G-code inspection, and documented limitations;
6. use the U1 later to measure fit, material interaction, support requirements, and print success.

If that narrow claim cannot be implemented, do not submit the fallback.

## 4. Existing assets to reuse

| Asset | Reuse |
| --- | --- |
| `scripts/export-print-stl.py` | Baseline GLB ingestion/export path and bounding-box diagnostics. |
| `public/assets/mint/champion-rover.glb` | Hero example asset. |
| `public/assets/tripo/chassis-{scout,hauler,raider}.glb` | Three additional test assets with similar generation pathology. |
| `public/prints/*.stl` | Existing output artifacts for regression comparison. |
| [PRINT_KIT.md](PRINT_KIT.md) | Honest print-profile and limitation language. |
| Clawdy Forge/game pipeline | Provenance story: generated champion → physical artifact. |

Do not depend on new Tripo exports. The games-workbench print-challenge notes say export access is blocked on the free plan; the fallback should use assets already in this repository.

## 5. Minimum viable fallback scope

If activated, implement only these five things:

### 1. Mesh evidence report

For each input GLB/STL:

- triangle count, bounding box, units/scale assumption;
- connected-shell count and size distribution;
- boundary/open-edge count;
- degenerate or duplicate triangle count where practical;
- loose-piece warnings;
- overhang/support risk heuristic;
- thin-feature warning at target print scale;
- explicit confidence levels rather than a fake “printable yes/no.”

### 2. Component map

Detect connected components and present them in a simple report or UI:

- body/chassis;
- wheels or wheel-like shells;
- loose accessories/detail pieces;
- unknown fragments.

Automatic labeling can be heuristic. The user must be able to override assignments.

### 3. Material assignment contract

Initial supported workflow:

- rigid material for structural body;
- flexible material for wheels/tires/joints where geometry permits;
- optional third/fourth material for visibly separate details.

Do **not** promise automatic texture-to-color conversion in the fallback. That is a harder problem involving UV-space color clustering, surface segmentation, watertight region construction, and slicer-specific 3MF paint metadata.

### 4. U1 print package

Best-case output, in descending order of preference:

1. valid multi-object/multi-material 3MF with toolhead assignments;
2. separate per-material STL files plus a documented assembly/orientation profile;
3. a validated monochrome STL plus a materialization roadmap.

Only the first two are credible fallback submissions. The third is not enough.

### 5. Software validation without a printer

Since no U1 is available, validate what can honestly be validated:

- generated files open in a mesh viewer;
- output geometry preserves source bounds within a measured tolerance;
- exported components are countable and inspectable;
- Snapmaker Orca/OrcaSlicer import or project validation if available locally;
- sliced-output statistics if slicing can be run: print time, filament per tool, toolchanges, support volume;
- regression tests for malformed meshes, empty meshes, transforms, quantization, and scaling.

Physical print validation remains a hardware-sponsorship milestone, not a current claim.

## 6. U1 Hardware Sponsorship rationale

A U1 is needed to test the questions slicing cannot answer:

- whether separated generated components can print as coherent rigid/flexible assemblies;
- TPU/rigid-material bonding or mechanical fit at practical tolerances;
- support removal from AI-generated organic geometry;
- whether loose/multi-shell generated pieces require merging, separation, or redesign;
- toolhead assignment workflow and actual multicolor/material print behavior;
- print time, waste, failure modes, and user-facing cost of turning digital game assets into physical artifacts.

Validation plan after receiving hardware:

1. print one known-good calibration object before any generated mesh;
2. print the monochrome champion rover baseline;
3. print one rigid-body/flexible-wheel component package;
4. record failures and iterate orientation/support/material assignments;
5. publish measured print time, material use, failures, fit tolerance, and finishing requirements;
6. release final profiles, sample files, and replication guide.

## 7. Build plan if activated

This only makes sense if activated by **Dec 16** at the latest, aligned with SolderSight's dataset abort gate. Later than that, the fallback should be abandoned rather than submitted half-finished.

| Date | Deliverable |
| --- | --- |
| Activation day | Explicit owner decision to abandon/narrow SolderSight. Freeze ForgePrint scope. Use the existing public Clawdy repo for the project URL; do not create a fresh repository late. |
| +1 day | Mesh evidence report on the four existing rover/chassis assets; component extraction prototype. |
| +2 days | Material assignment data contract and per-component export. |
| +3 days | Multi-material 3MF or per-material STL package output; import validation. |
| +4 days | Orca/slicing validation or documented blocker; regression tests; example print package. |
| +5 days | README, demo evidence, limitations, sponsorship validation protocol, forum copy. |
| +6 days | Initial forum post. Target Dec 22 or earlier. |
| Dec 23–24 | Corrections and evidence replies only; no new scope. |

## 8. Form positioning

If this becomes the submission:

- Project category: **Software** or **3mf converter**, depending on final artifact.
- Track: **U1 Hardware Sponsorship**.
- Originality: **Derivative / Improvement** — it extends the pre-existing Clawdy print pipeline and uses generated Clawdy/Tripo assets.
- Paid: No.
- Open-source status: decide before posting; do not claim a license the repo does not carry.

Honest summary skeleton:

> ForgePrint U1 converts AI-generated game assets into manufacturing-aware multi-material print packages. Generated meshes are usually texture-first, multi-shell and physically ambiguous. The pipeline exposes their components and printability hazards, lets the user assign rigid and flexible materials to meaningful parts, exports a U1/Orca-consumable package, and validates everything that can be validated before physical printing. I am requesting a U1 to measure real print behavior, material fit, support needs, and failure modes on the four-toolhead machine.

## 9. Abort gates

Do not submit this fallback if any of the following remain true on Dec 21:

- output is still only a monochrome STL exporter;
- no multi-component or multi-material package exists;
- Snapmaker Orca/OrcaSlicer validation cannot be performed or convincingly substituted;
- the project cannot explain why it is different from SliceGate, Snapmaker Studio, Melt3D, or generic conversion tools;
- mesh evidence is too unreliable to show honestly;
- the submission would be mostly a roadmap rather than a working artifact;
- activating it would destroy the higher-priority SolderSight submission without producing a better one.

## 10. Relationship to Clawdy's main roadmap

Even if the competition fallback is never submitted, a small part of this work is useful to Clawdy itself:

- better printability honesty in [PRINT_KIT.md](PRINT_KIT.md);
- mesh-component diagnostics before offering “print your champion” broadly;
- safer user expectations around loose pieces, supports, and material choice;
- a future physical-artifact feature if the game develops a real audience.

The competition must not be allowed to drag the main CLAY/product roadmap into a generic CAD-tool detour.
