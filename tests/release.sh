#!/usr/bin/env bash
# Release acceptance checkpoint: push only if every validation panel passes.
set -euo pipefail
cd "$(dirname "$0")/.."
node --test tests/*.test.mjs
python3 tests/ui.py
git -c push.negotiate=true push origin main
