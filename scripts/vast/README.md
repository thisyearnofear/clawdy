# Vast.ai cloud run — operator runbook

The plan and entry framing live in [docs/VAST_SHOWCASE.md](../../docs/VAST_SHOWCASE.md). This file is the mechanical runbook for the cloud execution itself.

## Prereqs (owner)

1. A Vast.ai account with a deposit ($5 minimum covers the whole experiment several times over).
2. Either the `vastai` CLI (`pip install vastai; vastai set api-key KEY`) or the web console for renting.
3. The account must accumulate **≥1 GPU-hour** on this project between Nov 4–29 — the matrix run satisfies this naturally on any GPU instance. Idle time does not count; run the training promptly after renting.

## Instance selection

Target: **high vCPU count per dollar**, not GPU power — ES training is rollout-bound on CPU cores (see the honest compute story in the showcase doc). Sort offers by `cpu_cores` / price. A 48–64+ vCPU instance at $0.40–0.80/hr is ideal. If two cheap types are available, renting both sequentially gives the cost-comparison table its second column.

Requirements: ubuntu-based image, ≥32 GB disk, direct SSH.

## Execution

```bash
# 1. rent instance, note SSH host/port and the $/hr actually paid
# 2. provision (a few minutes, mostly npm ci)
ssh -p PORT root@HOST 'bash -s' < scripts/vast/cloud-setup.sh

# 3. run the matrix — this is the measured artifact. nohup so ssh drops don't kill it.
ssh -p PORT root@HOST 'cd /root/clawdy && nohup npx tsx scripts/vast/matrix-train.ts \
  --cost-per-hour ACTUAL_HOURLY_PRICE \
  > vast-out-driver.log 2>&1 &'

# 4. poll progress (manifest is rewritten after every unit)
ssh -p PORT root@HOST 'tail -5 /root/clawdy/vast-out-driver.log; ls /root/clawdy/vast-out/'

# 5. when complete, pull artifacts and DESTROY THE INSTANCE immediately —
#    cost accounting ends at destroy time, not at training end.
scp -P PORT -r root@HOST:/root/clawdy/vast-out ./vast-out-run1
```

## After the run

- `manifest.json` is the cost-accounting artifact: wall-clock per unit, per-seed margins, selection results, instance price.
- The champion checkpoints (`*-champion.json`) validate against Clawdy's `season-0.checkpoint.v3` contract — verify locally with `validateCheckpoint` before filming.
- The clip: champion vs starter in the live game, one unedited take.
- GPU-hour verification: Vast console shows instance runtime; screenshot it for the submission evidence.

## Failure handling

- A failed unit does not kill the matrix — the manifest records it and selection skips it. Check `<unit>.log`.
- If the instance dies mid-matrix, rent another and rerun with `--seeds` restricted to the missing units; the manifest is resumable by inspection (each unit writes its own checkpoint file).
- Never leave an instance running idle "just in case" — that is exactly the spend the rules exclude and the write-up must not include.
