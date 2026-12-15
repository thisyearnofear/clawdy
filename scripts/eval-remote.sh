#!/usr/bin/env bash
# scripts/eval-remote.sh — run Clawdy's held-out evaluation inside a Daytona
# sandbox instead of on the local machine (Build Break / Daytona partner
# integration; extends the Vast remote-training story).
#
# What it does:
#   1. creates a fresh Daytona sandbox from the registered node22 image,
#   2. clones the public repo at a git ref (default: main HEAD),
#   3. npm ci + runs the eval script (default: npm run eval:holdout),
#   4. copies the resulting docs/eval-*.json artifact back here,
#   5. deletes the sandbox (pass --keep to leave it running for debugging).
#
# Usage:
#   npm run eval:remote                      # eval:holdout @ origin/main
#   npm run eval:remote -- --ref <sha|branch>
#   npm run eval:remote -- --script eval:gate
#   npm run eval:remote -- --keep
#
# Requires: daytona CLI authenticated (daytona whoami), git, curl.
# The eval runs against committed code only — pass --patch <file> to apply a
# local diff first (e.g. to evaluate uncommitted work).

set -euo pipefail

REPO="https://github.com/thisyearnofear/clawdy.git"
IMAGE="node22"
REF="main"
SCRIPT="eval:holdout"
KEEP=0
PATCH_FILE=""
OUT_DIR="$(cd "$(dirname "$0")/.." && pwd)/docs"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --ref) REF="$2"; shift 2 ;;
    --script) SCRIPT="$2"; shift 2 ;;
    --patch) PATCH_FILE="$2"; shift 2 ;;
    --keep) KEEP=1; shift ;;
    -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
done

STAMP="$(date +%Y%m%d-%H%M%S)"
SANDBOX_NAME="clawdy-eval-${STAMP}"
SANDBOX_ID=""

cleanup() {
  if [[ -n "$SANDBOX_ID" && "$KEEP" -eq 0 ]]; then
    echo "==> deleting sandbox $SANDBOX_NAME"
    daytona sandbox delete "$SANDBOX_ID" --yes >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

echo "==> creating sandbox $SANDBOX_NAME (image $IMAGE)"
SANDBOX_ID="$(daytona sandbox create --image "$IMAGE" --name "$SANDBOX_NAME" --cpu 2 --memory 6144 --disk 20480 --output json | python3 -c 'import json,sys; print(json.load(sys.stdin)["id"])')"
echo "    sandbox: $SANDBOX_ID"

echo "==> bootstrapping sandbox (ca-certificates for git https)"
daytona sandbox exec "$SANDBOX_ID" -- bash -lc 'apt-get update -qq && apt-get install -y -qq ca-certificates >/dev/null 2>&1 || true'

echo "==> cloning $REPO @ $REF"
daytona sandbox exec "$SANDBOX_ID" -- bash -lc "git clone --depth 1 --branch '$REF' '$REPO' ~/clawdy 2>/dev/null || (git clone '$REPO' ~/clawdy && cd ~/clawdy && git checkout '$REF')" >/dev/null

if [[ -n "$PATCH_FILE" ]]; then
  echo "==> applying patch $PATCH_FILE"
  daytona sandbox cp "$PATCH_FILE" "$SANDBOX_ID":/tmp/eval.patch >/dev/null
  daytona sandbox exec "$SANDBOX_ID" -- bash -lc 'cd ~/clawdy && git apply /tmp/eval.patch' >/dev/null
fi

echo "==> npm ci"
daytona sandbox exec "$SANDBOX_ID" -- bash -lc 'cd ~/clawdy && npm ci --no-audit --no-fund >/tmp/npm-ci.log 2>&1 && echo OK || (tail -20 /tmp/npm-ci.log; exit 1)'

echo "==> running npm run $SCRIPT (this can take a while)"
daytona sandbox exec "$SANDBOX_ID" -- bash -lc "cd ~/clawdy && npm run $SCRIPT" || {
  echo "!! eval failed inside sandbox" >&2
  exit 1
}

EVAL_JSON="$(daytona sandbox exec "$SANDBOX_ID" -- bash -lc 'ls -t ~/clawdy/docs/eval-*.json 2>/dev/null | head -1' | tr -d '[:space:]')"
if [[ -z "$EVAL_JSON" ]]; then
  echo "!! no eval-*.json artifact found in sandbox docs/" >&2
  exit 1
fi

SAFE_SCRIPT="${SCRIPT//:/-}"
SAFE_REF="${REF//\//-}"
DEST="$OUT_DIR/eval-remote-${SAFE_SCRIPT}-${SAFE_REF}-${STAMP}.json"
daytona sandbox cp "$SANDBOX_ID:$EVAL_JSON" "$DEST" >/dev/null
echo "==> artifact saved: $DEST"
if [[ "$KEEP" -eq 1 ]]; then
  echo "==> sandbox kept: $SANDBOX_ID ($SANDBOX_NAME)"
fi
