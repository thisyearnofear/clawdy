# Clawdy — Development and Release Guide

**Accepted Direction:** Season 0: Train Your Champion.

This guide replaces retired contract and web3 deployment instructions. No wallet funding, chain deployment, indexer, or financial persistence service is a Season 0 prerequisite.

---

## Local Development & Commands

### Prerequisites
- Node.js: v20+ or v24+
- npm: v10+

### Install Dependencies
```bash
npm ci
```
*(Runs postinstall to verify `@dimforge/rapier3d-compat` version 0.19.2)*

### Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to access the interactive 3D arena.

### Orbis broadcast (optional; live video)

`REACTOR_API_KEY` is server-only and read by `app/api/reactor/token/route.ts`, which mints a one-session, 5-minute token for the browser. Set it for Production and Preview as a sensitive variable (`printf '%s' "$KEY" | vercel env add REACTOR_API_KEY production --sensitive`) and in `.env.local` for local dev. Without it, Go live reports a connection error and Storyboard mode still works. CLI deploys (`vercel --prod`) work because `prepare` tolerates a missing `.git`.

### Convex sync (optional locally; live in production)
```bash
# First time on a machine (already logged in to Convex):
npx convex project create clawdy --team <team-slug>
npx convex deployment create <team>:clawdy:season0 --type dev --select --default --region us
npx convex deployment create <team>:clawdy:production --type prod --default --region us
npx convex dev --once
npx convex deploy --yes
```

If the local `.env.local` points at an anonymous dev backend (`CONVEX_DEPLOYMENT=anonymous:*`, `NEXT_PUBLIC_CONVEX_URL=http://127.0.0.1:3210`), `npx convex deploy` errors with "developing anonymously" because it cannot resolve cloud auth. Pass the prod deployment explicitly instead:

```bash
CONVEX_DEPLOYMENT=prod:accomplished-capybara-638 npx convex deploy --yes
```

The Forge (`convex/forge.ts`) needs `TRIPO_API_KEY` on the Convex deployment — server-side only, never shipped to the client:

```bash
CONVEX_DEPLOYMENT=prod:accomplished-capybara-638 npx convex env set TRIPO_API_KEY <key>
```

(Set on prod Oct 5; verified the same day by comparing a hash of the prod value with the local key. `npx convex env get` prints the secret, so compare hashes, not values.) Without it `forge.start` fails with `forge-not-configured`; nothing else depends on it. Optional: `FORGE_PER_ACCOUNT_LIMIT` (default 2) and `FORGE_GLOBAL_CREDIT_CAP` (default 2000 credits; a forge reserves 40).

Public proof publication (`convex/proofRun.ts`) uses a dedicated low-value chain publisher key, server-side only. Never paste the key into git, docs, logs, or client-visible env vars:

```bash
# read the key from an operator-held file; do not print it
CONVEX_DEPLOYMENT=prod:accomplished-capybara-638 npx convex env set PROOF_PUBLISHER_PRIVATE_KEY "$(cat /path/to/proof-testnet-ed25519.key)"
CONVEX_DEPLOYMENT=prod:accomplished-capybara-638 npx convex env set PROOF_PUBLICATION_NETWORK testnet
CONVEX_DEPLOYMENT=prod:accomplished-capybara-638 npx convex env set ASSET_BASE_URL https://clawdy.trustfall.xyz
```

The testnet and mainnet Move packages are compiled into `services/proofNetworks.ts`; use `PROOF_PUBLICATION_PACKAGE_ID` only for a newer package. Optional hard caps are `PROOF_PUBLICATION_WALRUS_EPOCHS` (default 3), `PROOF_PUBLICATION_MAX_WAL_COST` (base units), `PROOF_PUBLICATION_MAX_UPLOAD_TIP_MIST`, `PROOF_PUBLICATION_MAX_ESTIMATED_SUI_MIST`, `PROOF_PUBLICATION_PER_OWNER_MS`, and `PROOF_PUBLICATION_GLOBAL_DAILY_CAP`. Mainnet is non-default and requires explicit owner approval plus a separately funded/bounded publisher key. For the December 2026 mainnet configuration, a ~96 KiB/3-epoch artifact measured about 35.3 million WAL base units, so the mainnet deployment needs a cap above that measurement (for example `PROOF_PUBLICATION_MAX_WAL_COST=40000000`) rather than the testnet-oriented 25 million default. The same artifact required a 2,579,480-mist upload-relay tip, so mainnet uses a 5 million-mist tip cap by default (`PROOF_PUBLICATION_MAX_UPLOAD_TIP_MIST` can override it); the smaller 1 million default remains for testnet. `convex/crons.ts` runs the proof sweep every 2 minutes; the action also uses lease ids so a restart cannot duplicate an in-flight paid write.

**The Forge needs the sweep cron.** A failed scheduled action is not retried, so a transient poll failure would otherwise leave a forge pending forever (player blocked, credits held). `convex/crons.ts` runs `forge.sweep` every 2 minutes to fail overdue forges and restart quiet polls; it ships with the normal `npx convex deploy`.

**Deploy from committed code.** `npx convex deploy` bundles the working tree, including other people's uncommitted edits (for example a half-done change to `services/chassis.ts`, which the league code imports). Deploy from a clean checkout of `main` instead:

```bash
git worktree add --detach /tmp/clawdy-deploy HEAD
ln -s "$PWD/node_modules" /tmp/clawdy-deploy/node_modules
(cd /tmp/clawdy-deploy && CONVEX_DEPLOYMENT=prod:accomplished-capybara-638 npx convex deploy --yes)
git worktree remove --force /tmp/clawdy-deploy
```

**Testing the Forge for real without touching prod.** The Forge needs a signed-in account, so prod cannot be exercised from the CLI. Use the local anonymous deployment instead: `npx convex dev` (keep it running; the local backend only stays up while a Convex command is attached, so scheduled polls will not fire otherwise), `npx convex env set TRIPO_API_KEY <key>`, create a user row with a throwaway internal mutation you do not commit, then `npx convex run forge:start '{"chassis":"scout","paint":"ice"}' --identity '{"subject":"<userId>|s1","issuer":"https://test"}'` and watch `forge:mine`. One run spends about 40 Tripo credits.

The Forge panel is client code: the Convex deploy alone does not show it. It appears after the Vercel project is redeployed.

Day-to-day local development:

```bash
npx convex dev
```

Writes `CONVEX_DEPLOYMENT` and `NEXT_PUBLIC_CONVEX_URL` into `.env.local`. With the URL set, the app runs an offline-first sync protocol (`services/syncEngine.ts` ⇄ `convex/sync.ts`): boot pulls the guest's full mirror (including tombstones), merges last-writer-wins with `localStorage`, restores records created on other devices, then flushes a persisted outbox (`clawdy_sync_queue_v1`). Runtime edits are diffed per record and queued; deletes propagate as tombstones; server-side caps (40 checkpoints / 200 examples / 50 matches / 40 jobs) are enforced at write time and surfaced in the Coach panel status chip with plain-language guidance (for example, that changes are saved on this device and will sync when back online, or that cloud storage is full and a JSON export remains available). Without the URL, the app stays `localStorage`-only. Players can export a checkpoint as JSON from **Coach → Brains, storage & sync** to back it up or move it to another browser. Convex is never on the physics or scored-match inference path.

**Payload validators must accept every field the client sends.** Convex object validators reject unknown fields, so a validator that omits a client-sent field breaks sync with a bare Server Error — as happened when `arenaActionV` omitted `resourceId` on collect actions and every collect lesson failed `upsertExample` (Dec 2026). `convex/__tests__/sync.test.ts` pins the real client collect shape as a regression test; update it whenever the `ArenaAction` shapes in `services/arenaEpisode.ts` change.

**Schema changes are a two-push, reviewed procedure.** `convex/schema.ts` changes with new *optional* columns go to a **preview/dev** deployment first together with any backfill (`npx convex run sync:backfillLegacy` — idempotent; stamps owner/LWW clocks and promotes legacy `payload` blobs into the typed `doc` column, flagging rejects as `payloadRejected` instead of destroying them). Verify on the preview, then push to prod. Never deploy a schema that narrows or reinterprets existing columns without the backfill having run. `convex.json` is required for the current deployment because Node actions must externalize the Mysten/Sui/Walrus packages; the default deploy still ships every module in `convex/`.

**Production (Vercel):** set `NEXT_PUBLIC_CONVEX_URL` to the **prod** deployment URL (e.g. `https://<deployment>.convex.cloud`) on the Vercel project, then redeploy so the client bundle inlines it. Live app: [https://clawdy.trustfall.xyz/](https://clawdy.trustfall.xyz/). Dashboard: Convex project `clawdy` on the team that owns the deployment. Sign-in needs extra Convex env vars on each deployment: see [AUTH.md](AUTH.md#deployments).

---

## Verification Commands

Every release or submission commit should pass these gates:

```bash
# 1. Run unit & integration test suites
npm test

# 2. Type checking
npx tsc --noEmit

# 3. Strict ESLint checks
npm run lint

# 4. Production Next.js static build
npm run build

# 5. Builder starter smoke test (exports a checkpoint; improvement claim requires additional held-out evaluation)
npm run starter:train
```

---

## Architecture & Deployment Notes

- **Hosting:** Production runs on Vercel ([clawdy.trustfall.xyz](https://clawdy.trustfall.xyz/)). Git pushes to `main` deploy; after changing `NEXT_PUBLIC_*` vars, redeploy so the client rebuild picks them up.
- **Convex:** system of record for the coaching lineage (checkpoints, examples, match/job history) under a browser **guest key**, or under a verified account when signed in (Convex Auth, GitHub; see [AUTH.md](AUTH.md)). Uniqueness is transactional (composite-index read-then-insert); ordering converges on the server `serverSeenAt` clock. Guest keys are exhibition-only; ranked ladder results require a signed-in account (single seam: `convex/lib/identity.ts`).
- **Client-Side Storage:** `localStorage` (`clawdy_checkpoints_v1`, `clawdy_examples_v1`) is a write-behind cache of the zustand arena store (`services/arenaStore.ts`) plus the sync outbox — instant boot, offline play, never a second source of truth when Convex is configured.
- **Import/Export:** Checkpoints are serialized to standard JSON files that can be imported and exported between browser sessions and builder CLI scripts.
- **World Assets:** Sandstone Basin terrain GLB is served statically with a SHA-256 pin in `services/arenaCourse.ts`. The Marble pipeline was retired and removed September 26, 2026 (git history holds the provenance); Spark bank bursts generate splats procedurally and load no Marble assets.
