#!/bin/sh
# Vercel CI task: run the Playwright smoke suite against this commit's
# deployment. Task images can't keep system packages installed during
# bootstrapping, so the browser comes from Playwright's own container, pinned
# to the installed @playwright/test version.
set -eu

# One Vercel project builds this repo, so the map has exactly one entry; its
# key is the package name Vercel CI resolved, which we don't depend on.
host=$(node -p 'Object.values(JSON.parse(process.env.VERCEL_DEPLOYMENT_URLS))[0]')
version=$(node -p 'require("@playwright/test/package.json").version')
repo=$(git rev-parse --show-toplevel)

# The Vercel CI proxy adds an OIDC token to requests for the deployment's own
# hostname, which gets through Deployment Protection without a bypass secret.
exec vercel-ci-docker-run --rm --init --ipc=host --user root \
  --volume "$repo:$repo" \
  --workdir "$PWD" \
  --env CI=true \
  --env "E2E_BASE_URL=https://$host" \
  "mcr.microsoft.com/playwright:v$version" \
  sh scripts/trust-ci-ca.sh ./node_modules/.bin/playwright test
