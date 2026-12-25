#!/usr/bin/env bash
# Installs dependencies for a Claude Code cloud session, from the lockfile so it is never rewritten.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
npm ci --no-audit --no-fund
