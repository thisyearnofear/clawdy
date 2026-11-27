#!/usr/bin/env bash
# Vast.ai instance provisioning for the champion-matrix training run.
# Tested target: plain ubuntu:22.04/24.04 or pytorch images on a fresh rental.
#
#   curl -sL <this file or scp it over> | bash
#
# After it finishes, the repo is at /root/clawdy with deps installed.
# Training itself is a separate step (see scripts/vast/README.md) so instance
# setup time is never conflated with training cost in the accounting.
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive

if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 22 ]; then
  echo "[setup] installing node 22"
  apt-get update -qq
  apt-get install -y -qq curl ca-certificates git >/dev/null
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi
echo "[setup] node $(node -v)"

if [ ! -d /root/clawdy ]; then
  echo "[setup] cloning clawdy (public repo)"
  git clone --depth 1 https://github.com/thisyearnofear/clawdy /root/clawdy
fi

cd /root/clawdy
echo "[setup] npm ci (this takes a few minutes on a fresh instance)"
npm ci --no-audit --no-fund 2>&1 | tail -2

echo "[setup] verifying the training pipeline with a 1-generation smoke run"
npx tsx scripts/train-es.ts --gens 1 --pairs 1 --tasks 1 --val 1 --save-every 0 --out /tmp/smoke.json 2>/dev/null | tail -3

echo "[setup] done — repo at /root/clawdy, pipeline verified"
