#!/bin/sh

set -e

export npm_config_loglevel=error

if [ "$NODE_ENV" = "production" ]; then
  npm ci --include=dev
  npm run build
  npm run start:prod
else
  npm i
  npm run start:dev
fi
