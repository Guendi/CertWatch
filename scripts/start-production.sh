#!/bin/sh
# Migrates the persistent database and supervises the web server and scheduler together.
set -eu
export NODE_ENV=production
export HOSTNAME="${HOSTNAME:-0.0.0.0}"
export PORT="${PORT:-3000}"
npm run db:setup
exec node node_modules/concurrently/dist/bin/index.js --kill-others --names web,scheduler \
  "node server.js" "node node_modules/tsx/dist/cli.mjs scripts/scheduler.ts"
