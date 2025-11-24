#!/bin/sh

set -e

export npm_config_loglevel=error

PORT=${PORT:-5173}

if [ "$NODE_ENV" = "production" ]; then
  npm ci --include=dev
  npm run build
  npm run preview -- --host --port "$PORT"
else
  npm i
  npm run dev -- --host --port "$PORT"
fi
