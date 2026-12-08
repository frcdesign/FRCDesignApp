#!/usr/bin/env bash
# Replaces local D1 with the PR environments' seed, from the seed archive: its libraries, test parts, made-up usage, and
# the owner as each library's admin. Needs `npx wrangler login` to the FRCDesign.org account. Thumbnails aren't copied,
# so cards show none locally. See docs/architecture/environments.md, "The seed".
set -euo pipefail

cd "$(dirname "$0")/../.."
mkdir -p .wrangler
npx wrangler r2 object get "frc-design-app-seed/d1.sql" --file .wrangler/seed.sql --remote
# Local D1 is replaced, not merged into: the seed creates every table.
rm -rf .wrangler/state/v3/d1
npx wrangler d1 execute DB --local --file .wrangler/seed.sql
npx wrangler d1 migrations apply DB --local
echo "Restored the seed into local D1."
