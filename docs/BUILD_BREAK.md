# Build Break (buildbreak.sh) — opportunity note

> Decision record written 2026-12-15, updated same day after owner decisions.
> Event runs 2026-12-14 → 2027-01-15. Build log: `hackathon.md` at repo root
> (maintained via the `buildbreak` skill in `.devin/skills/buildbreak/`).

## Owner decisions (Dec 15)

- **Enter.** First submission target: **Week 2 (Dec 21–27)** — submit with
  whatever is real by then (floor: Convex + Sentry), then re-enter in Weeks
  3–5 as integrations land. The same app may be re-entered each week; each
  week is a fresh prize shot at the then-current build.
- **Build these partner integrations** (all must be real product features):
  1. **AssemblyAI** — voice coaching: hold-to-talk coach input → transcript →
     existing `coach-intent` pipeline. Natural extension of "chat is the
     coaching interface."
  2. **Supermemory** — persistent per-player coach memory: approved
     corrections, doctrine preferences, champion identity across sessions.
     Serves the "champion has a life between sessions" retention goal.
  3. **Revyl or Daytona** — verification infra: Revyl agentic QA in CI, or
     Daytona sandboxes for remote eval/training jobs (extends Vast work).
     Pick one; both count via checked-in CI/SDK usage.
- **Already counting:** Convex (deep: schema, queries, mutations, actions,
  HTTP actions, crons, auth, sync) and Sentry (`@sentry/nextjs`, wired —
  confirm `NEXT_PUBLIC_SENTRY_DSN` is set on the Vercel production env).
- **Skipped as bolt-ons:** WorkOS (auth churn), Firecrawl/Treg/Composio (no
  honest product fit), Entire (git forge doesn't belong inside the app).
  Photon ("text your champion") is a possible Week 4–5 stretch only.

## Prerequisites — verified Dec 15

- Repo `thisyearnofear/clawdy` is **public**; live app
  `https://clawdy.trustfall.xyz` returns 200.
- `hackathon.md` created with Convex + Sentry evidence.
- Still needed: sign in at https://buildbreak.sh (name, email, X handle);
  confirm Sentry DSN is live in prod; API keys/accounts for AssemblyAI and
  Supermemory (paid services — owner action).

## Workstreams before Week 2 submission

| # | Workstream | Effort | Blocker |
| --- | --- | --- | --- |
| 1 | ~~AssemblyAI voice coach~~ — **implemented Dec 15**: `/api/coach-transcribe` + mic in Coach panel; verified end-to-end on Daytona sandbox (real transcript returned); 8 new tests, tsc/eslint/vitest clean | S | ~~API key~~ done — needs `ASSEMBLYAI_API_KEY` on Vercel prod env + commit/deploy |
| 2 | ~~Supermemory coach memory~~ — **implemented Dec 15**: `/api/coach-memory` + save-on-train + "Your coach remembers" recall in Coach panel; guest-key namespaced; tsc/eslint/926 tests clean on Daytona | S | needs `SUPERMEMORY_API_KEY` on Vercel prod env + commit/deploy |
| 3 | ~~Revyl CI QA OR Daytona remote-eval~~ — **chose Daytona, implemented Dec 15**: `npm run eval:remote` runs held-out evals in a Daytona sandbox; verified end-to-end | S | — |
| 4 | `hackathon.md` stays current via `/buildbreak` after each landing | S | — |
| 5 | Submit at buildbreak.sh in Week 2 window; re-enter Weeks 3–5 | S | items 1–3 optional for first entry |

## Event facts

- Five-week virtual build event run by Convex with 12 partners (WorkOS,
  Firecrawl, Daytona, Treg, Photon, Composio, Mastra, AssemblyAI, Revyl,
  Supermemory, Entire, Sentry). $18k+ total prizes; a new prize unlocks each
  Monday. Winners announced 2027-01-22.
- Rules: build with the Convex + partner stack. Submit a live URL + public
  GitHub repo via buildbreak.sh sign-in. One submission per person/team per
  week; the same app may be re-entered in later weeks. Teams max 2. 18+.
- Weeks 1–4 close Sunday 11:59 PM PT; Week 5 / final deadline Fri 2027-01-15
  5:00 PM PT. Machine-readable event reference: https://buildbreak.sh/llms-full.txt
- Judges verify the repo actually uses the partner stack — integrations must
  be real, not claimed.

## Fit for Clawdy

Strong — agent-league product on Convex, on-theme for an AI-agent event:

- Next.js + Convex app; Convex synchronization is wired into the arena/app
  layer. Public repo: `thisyearnofear/clawdy`. Live: `clawdy.trustfall.xyz`.
- The coach → approve → train → compete → replay loop is exactly the kind of
  agentic app the partner judges (Composio, Mastra, AssemblyAI, Supermemory)
  will recognize.
- Very active codebase (commit 2026-12-13); training worker, replay
  cinematics, tournament brackets already shipped.

Gaps before submitting:

- Partner stack beyond Convex needs deliberate additions — pick integrations
  that are real product features, not bolt-ons:
  - **AssemblyAI** — transcription for coaching voice input (coach-by-voice
    fits the coaching interface naturally).
  - **Sentry** — error monitoring for the training worker / arena session.
  - **Supermemory** — persistent memory across coaching sessions per player.
  - **Composio/Mastra** — only if a genuine agent-tool surface emerges.
- Confirm the deployed build matches HEAD before submitting the live URL.
- Victoria VR hackathon closed Nov 27 (did not place) — see
  `docs/AI_BUILDER_HACKATHON.md` archive note; Build Break is a fresh entry,
  not a continuation.
- Keep a `hackathon.md` build log per the Build Break skill
  (https://github.com/waynesutton/buildbreak/tree/main/skills/buildbreak).

Suggested entry: Week 2+ — the codebase is mid-flight; giving it a week to
settle plus time for 1–2 partner integrations beats rushing Week 1.
