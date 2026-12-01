# First-run research: default into Clash, defer the doors

Question: should a new player choose doors up front, or drop straight into an
unranked Clash with Prove visible but not required?

Verdict: **substantiated — defer the choice, don't delete it.** Preselect Clash
as the path of least resistance; keep Prove one tap away. Evidence below.

## 1. Seconds to play decide retention

- GameAnalytics 2026 benchmarks (16,000+ mobile games, 2025 data): median D1
  ~22%, D7 under 4%, D30 under 1%. Top decile ~40% D1; top 1% 64–68% D1. The
  gap is decided by onboarding and the early loop.
  (gameanalytics.com/reports/2026-mobile-pc-gaming-benchmarks)
- Meta internal data (top Quest games): 30+ minutes on day one → 3× more likely
  to return than under 5 minutes. Every pre-play screen taxes the day-one time
  budget that predicts return. (developers.meta.com, Growth Insights Series)
- Slither.io (68M+ mobile downloads; Google's most-searched US game of 2016):
  "two-second activation — name optional, Play, in a real match." Zero install
  friction ranked the #1 growth factor, ahead of game design.
  (news.viverse.com/post/what-are-io-games; dinogame.gg)
- Clawdy already owns no-wallet browser-native entry; the door choice is the
  largest remaining pre-play friction.

## 2. Play first, teach just-in-time

- Andersen et al., CHI 2012 (45,000 players, 3 games): tutorials lifted playtime
  (+29%) and progress (+75%) only in Foldit, the complex/unconventional game.
  Negligible effect in simpler games; no evidence that restricting freedom aids
  learnability; players learn more from experimentation than text.
  (grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf)
- Mapping: Clawdy's core loop (race, collect, survive) is watch-and-learn; the
  meta loop (chassis, coaching, training) is the complex layer. Race with zero
  instruction; teach the meta at point of need — already the architecture
  (LiveCall, run tips, unlock note).
- Apple (Clash Royale model): five progressive micro-tutorials, self-directed
  play ASAP, everything skippable. Roblox creator docs: contextual tutorials
  triggered by natural play retain better. NNGroup: reveal complexity gradually
  while providing immediate value.

## 3. Preselect, don't remove

- Iyengar & Lepper jam study: 24 varieties → ~3–4% conversion; 6 → ~30%.
  NNGroup: excess choice fatigues and abandons.
- Counterweight — Reutskaja, Cheek, Iyengar & Schwartz 2022 (N=7,436, six
  countries): choice *deprivation* is more common and more consequential than
  overload. Drachen F2P heuristics + 2025 autonomy study: forced no-choice
  onboarding damages engagement; autonomy-supportive onboarding deepens it.
- Net: smart default (Clash), visible alternative (Prove). Neither homework nor
  deprivation.

## 4. Virality lives in the shareable moment

- Wordle: 90 players → ~2M in two months on a player-invented spoiler-free grid;
  32.2M tweets from 3.3M people (Twitter engineering). Wardle's factors:
  scarcity, simplicity, limited commitment; Vox: "low social labor." The loop
  matters more than the button.
- .io teardown: post-match invite carrying score + short URL; leaderboards as
  social proof; 30s–3min sessions that fit a group chat.
- Gap: share PNG, replay clip, and shared-league replays exist but aren't wired
  into a loop. Next build: one-tap share at full time (peak moment) with result
  + challenge ("my student beat the house — can yours?"), spoiler-safe.

## 5. Attachment is the D7 engine

- Deconstructor of Fun, AI-companion teardown (2026): raising/adventure days
  beat chat days on 7-day return by 5.4pp in every cohort and market. Mechanisms:
  the character visibly lives between sessions; care has visible consequences.
- CHI 2025 (AI characters): players bond as nurturer / companion / self —
  design for all three. Tamamon: naming + first touch flip users from "testing
  UI" to "in a relationship."
- Reframe: session-1 goal isn't just a first race, it's the first "it did what
  I taught it" moment. Fastest path: name the champion pre-race, first Train
  inside session one, between-session presence later.

## What we are / aren't doing

- Doing: auto-start (or single-dominant-Play) unranked Clash for first run;
  Prove introduced after first Train ("now prove it holds"); peak-moment share
  loop; champion naming as commitment mechanic.
- Not doing: removing Prove from first-run visibility; front-loading meta
  tutorials; any new onboarding UI before the share loop ships.
- Measuring: time-to-first-tick, FTUE completion (first Train), D1/D7 against
  22%/4% median and 40%/11–12% top-decile bands; playtest pass bar in
  docs/PLAYTEST.md.
