# Hackathon log

- **Project:** Clawdy
- **Event:** Build Break
- **What it does:** An agent-training league in a browser 3D arena: coach a rover agent in plain English, approve examples, train a small policy checkpoint, then publish the frozen brain to compete in headless matches with replayable evidence.
- **Live app:** https://clawdy.trustfall.xyz
- **Repo:** https://github.com/thisyearnofear/clawdy
- **Frontend:** Vercel
- **Convex deployment:** https://accomplished-capybara-638.convex.cloud
- **Components:** none
- **Partner stack:** convex, sentry, assemblyai, daytona, supermemory
- **Convex features:** schema + indexes, queries, mutations, actions, HTTP actions, crons, scheduled functions, Convex Auth, realtime queries, offline-first sync
- **Auth:** Convex Auth
- **AI models:** OpenAI-compatible chat models via env-configured provider chain (default `gpt-4o-mini`) for coach-intent, doctrine, arena-intent, world-intent and caster routes; fal video model for steal-highlight clips
- **Started:** 2026-10-07T00:00:00Z
- **Last updated:** 2026-12-15T00:00:00Z

## Partner evidence

- **Convex:** schema, indexes, queries, mutations, actions, HTTP actions, crons (6-hour league rounds, forge sweep, proof-publication sweep), Convex Auth, offline-first client sync (`convex/schema.ts`, `convex/sync.ts`, `convex/crons.ts`, `convex/http.ts`, `convex/auth.ts`, `convex/auth.config.ts`, `components/ConvexClientProvider.tsx`, `services/syncEngine.ts`)
- **Sentry:** error monitoring and session replay in the Next.js client and server (`sentry.client.config.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`, `next.config.ts`, `@sentry/nextjs`); active in production when `NEXT_PUBLIC_SENTRY_DSN` is set
- **AssemblyAI:** pre-recorded transcription for coach voice notes — browser records a clip, `/api/coach-transcribe` uploads to AssemblyAI and returns editable note text (`services/voiceTranscription.ts`, `app/api/coach-transcribe/route.ts`, `components/workbench/CoachPanel.tsx`); hidden when `ASSEMBLYAI_API_KEY` is unset
- **Daytona:** build tooling — `npm run eval:remote` creates a Daytona sandbox, clones the repo, runs the held-out eval suite and pulls the JSON artifact back (`scripts/eval-remote.sh`, `package.json`)
- **Supermemory:** per-player coach memory — a compact fact is saved when a brain finishes training and recalled facts surface in the Coach panel, namespaced per guest key (`services/coachMemory.ts`, `app/api/coach-memory/route.ts`, `components/workbench/CoachPanel.tsx`, `components/environment/ArenaScene.tsx`); hidden when `SUPERMEMORY_API_KEY` is unset

## Log

### before Build Break
Clawdy predates Build Break. The repo's Git history was recovered once already (a `.git` deletion checkpoint in November), so the earliest visible commit (Oct 7) understates the real start. Since then the app grew into a full agent-training league: a fixed-step Rapier arena with a pinned terrain course, an 8-class MLP policy checkpoint format with supervised in-browser/CLI training, a coach loop (chat intent → reviewable examples → approve → train), headless tournament brackets, replay recording/scrubbing/cinematics, Convex-backed account sync with brains, challenges and scheduled league rounds, Sentry error monitoring, and a Sui/Walrus evidence layer that publishes hash-anchored proof packs for trained champions. The app is live at clawdy.trustfall.xyz on Vercel + Convex.

### 2026-12-15 - working tree
Added coach voice notes for Build Break: the Coach panel records a short clip in the browser, POSTs the audio to a new `/api/coach-transcribe` route, and AssemblyAI returns the transcript as editable note text that flows through the same coach-intent path as typed notes. The mic button only appears when `ASSEMBLYAI_API_KEY` is configured; typed coaching is unchanged.

### 2026-12-15 - working tree
Added `npm run eval:remote` (Daytona): creates a sandbox from the node22 image, clones the repo at a ref, installs deps, runs the held-out eval suite and copies the resulting `eval-*.json` artifact back to `docs/`, then deletes the sandbox. Verified end-to-end — a full `eval:holdout` run completed remotely and its artifact was pulled back locally.

### 2026-12-15 - working tree
Added coach memory via Supermemory: when a brain finishes training the app saves a compact fact (brain name, parent, lesson count, focus, top rationales) through `/api/coach-memory`, and the Coach panel recalls stored facts on open under "Your coach remembers". Scoped per guest key; presentation/context only — never sim or training input. Hidden when `SUPERMEMORY_API_KEY` is unset.

### 2026-12-15 - working tree
Verified coach memory end-to-end against the live Supermemory API and fixed recall: document search uses `searchMode: "hybrid"` (the `"memories"` mode only returns asynchronously extracted memories and stays empty for short facts) and results parse the `chunk` field hybrid search returns (`services/coachMemory.ts`). A real save→recall round-trip returned the stored fact.
