# CLAY Hackathon III submission copy

Draft form-ready copy for Clawdy. Keep the honest claim boundary intact: the system proves artifact integrity, replay validity, frozen-policy reproduction, and chain-anchor agreement. It does **not** claim zero-knowledge or cryptographic proof that the original training computation executed correctly.

## Title

Clawdy: Verifiable Agent Training League

## One-liner

Coach an autonomous rover in plain English, train real weights, then publish a Walrus-hosted evidence pack whose exact hash is anchored on Sui.

## Short description

Clawdy is an agent-training league where you never drive the rover. You watch it race, describe the behavior you want, approve measured lessons from real decisions, and train a small neural policy. Then the coaching controls lock and the frozen brain competes alone.

For CLAY III, Clawdy adds public proof publication: the server re-runs a certification match, stores the evidence pack on Walrus, and anchors its SHA-256 on Sui mainnet. Anyone can open the proof page or run the independent verifier — no wallet required.

## Full description

Clawdy is an agent-training league in a physical arena. The player is a coach, not a driver: watch an autonomous rover race for energy cores, type a doctrine in plain English, approve a few measured lessons from real recorded decisions, and train real policy weights in the browser. The payoff is watching the frozen brain use what you taught it after coaching is locked.

The CLAY build makes that training evidence public and inspectable. After training, a player can explicitly publish a proof. Clawdy's server validates the checkpoint, re-runs a public certification match against a house benchmark, builds a canonical evidence pack, compresses it, stores it on Walrus, verifies the bytes it reads back, and anchors the exact artifact SHA-256 in a minimal Move registry on Sui mainnet.

The proof page recomputes the evidence rather than trusting a badge. The CLI verifier goes further independently: it checks artifact integrity, checkpoint identity, both replay simulations, frozen-policy reproduction of the recorded match, the aggregate result, and the Sui object readback.

This is not “AI chat with a wallet.” The AI product is the coaching-to-weights loop; Sui and Walrus are the durable receipt layer. The chain interaction is server-paid and invisible to the player, so the first minute stays wallet-free.

## Why this fits Sui

- Walrus stores the complete public evidence artifact.
- Sui anchors the exact artifact digest in a small immutable proof registry.
- The Move package does one thing well: notarize evidence. Game state, scoring, training, and replay execution stay off-chain where they belong.
- The public verifier lets judges inspect the artifact rather than trusting the application database or UI.

## Canonical mainnet proof

- Proof page: https://clawdy.trustfall.xyz/proof/a0wTdHPS6Fa-
- Mainnet package ID: `0x25207be9b7a3814e018c5fbb608dd83374de49faad0b2bdfdaa2740c46c979c7`
- Walrus blob: `c9Cwyn4S5cfqJ4osOMGFD6BI8t94lq6GPSK_LE3A-zA`
- Artifact SHA-256: `56aac255eb0ab909b3a3472454c24bafecfde3f5520daa0054beae02aaffda85`
- Sui proof object: `0xa1dc7bfb3232c2bab33cdfe6d338e5e6da05fe57c1507b3c4123672b46ed77e5`
- Sui anchor transaction: `57cguu7csb7jkQRke5DPP9QuQdgQapB6hoLg66KAN3iH`

Independent verification:

```bash
npm run proof:verify -- \
  c9Cwyn4S5cfqJ4osOMGFD6BI8t94lq6GPSK_LE3A-zA \
  56aac255eb0ab909b3a3472454c24bafecfde3f5520daa0054beae02aaffda85 \
  --network mainnet \
  --sui-object 0xa1dc7bfb3232c2bab33cdfe6d338e5e6da05fe57c1507b3c4123672b46ed77e5
```

## Links

- Live app: https://clawdy.trustfall.xyz/
- Demo video: https://youtu.be/1xw-kWYm89E
- Repository: https://github.com/thisyearnofear/clawdy
- Square logo PNG: `public/clay-logo-1024.png`
- Square logo SVG source: `public/clay-logo.svg`

## Pre-existing work vs in-window work

### Pre-existing before CLAY III

- The core arena, coaching interface, checkpoint format, training loop, replay system, held-out evaluation harness, and production web application.
- Blender-authored terrain, physics/collision integration, doctrine drafting, practice comparison, and tournament/league foundations.

### Built or hardened during CLAY III

- Guided first coaching loop so a new player can type a doctrine, approve measured lessons, train, and see behavior change in the first session.
- Canonical proof-pack schema with strong checkpoint, recording, artifact, and canonical-pack digests.
- Gzip artifact encoding and publication-safety validation.
- Server-paid Walrus upload pipeline with resumable write state, readback verification, cost preflights, rate limits, leases, and public/private metadata separation.
- Minimal Move proof registry, deployed to Sui testnet and mainnet.
- Public proof page and independent CLI verifier.
- Shared-replay conversion path and first-boot race fixes.
- Offline/degraded-service gameplay verification.
- Mobile layout fixes for the proof path.
- Mainnet cost measurement, publisher-key separation, mainnet deployment, and canonical mainnet proof.

## Honest limitations

- The evidence pack does not cryptographically prove that training computation was executed correctly. It proves artifact integrity, checkpoint identity, replay validity, frozen-policy reproduction, and anchor agreement.
- The browser is a product/development environment, not a trusted ranked-match enclave.
- Public proofs use a dedicated public certification scenario; hidden evaluation scenarios remain private and are not published.
- The first mainnet proof is real and verified, but the publication budget is intentionally small and rate-limited.

## Demo video outline (3–5 minutes)

1. Hook: “I typed a personality into a machine — here is the receipt.”
2. Type/edit a doctrine, approve measured lessons, train real weights.
3. Show the behavior comparison and hands-off frozen-brain race.
4. Publish public proof; show Walrus/Sui status becoming live.
5. Open the proof page and run the CLI verifier.
6. Explain exactly what is proven — and what is not.
7. Close on the broader thesis: agents need portable evidence when they compete or make performance claims.
