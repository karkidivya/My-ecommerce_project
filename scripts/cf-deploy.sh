#!/usr/bin/env bash
# Deploys the last commit to Cloudflare Workers:  npm run cf:deploy
#
# Why a clean copy: the OpenNext build copies every .env* file it finds into
# the uploaded worker. Building from a fresh `git worktree` (where .env does
# not exist, because it is gitignored) keeps local passwords out of the upload.
# Live secrets (DATABASE_URL, ADMIN_PASSWORD, JWT_SECRET) are Cloudflare
# secrets: `npx wrangler secret put NAME`.
#
# Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID in the environment, or
# a `npx wrangler login` session.
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

if [ -n "$(git status --porcelain)" ]; then
  echo "⚠  You have uncommitted changes. Only the last commit ($(git rev-parse --short HEAD)) is deployed."
fi

TMP="$(mktemp -d)"
BUILD="$TMP/build"
cleanup() { git -C "$ROOT" worktree remove --force "$BUILD" >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT

git worktree add --quiet --detach "$BUILD" HEAD
# APFS clone on macOS (instant), plain copy elsewhere.
cp -cR node_modules "$BUILD/node_modules" 2>/dev/null || cp -R node_modules "$BUILD/node_modules"

# NEXT_PUBLIC_* values are baked in at build time: take them from wrangler.jsonc.
eval "$(node -e '
  const fs = require("fs");
  const text = fs.readFileSync("wrangler.jsonc", "utf8").replace(/^\s*\/\/.*$/gm, "");
  const vars = JSON.parse(text).vars || {};
  for (const [k, v] of Object.entries(vars))
    if (k.startsWith("NEXT_PUBLIC_")) console.log(`export ${k}=${JSON.stringify(String(v))}`);
')"

cd "$BUILD"
npx opennextjs-cloudflare build

# Refuse to upload if any local secret slipped into the bundle.
node --input-type=module -e '
  const env = await import(process.cwd() + "/.open-next/cloudflare/next-env.mjs");
  const leaked = Object.values(env).flatMap((m) => Object.keys(m || {}))
    .filter((k) => ["DATABASE_URL", "ADMIN_PASSWORD", "JWT_SECRET"].includes(k));
  if (leaked.length) { console.error("✗ Secrets found in the build (" + [...new Set(leaked)].join(", ") + "). Not deploying."); process.exit(1); }
'


npx wrangler deploy
