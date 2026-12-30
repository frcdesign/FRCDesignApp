#!/usr/bin/env bash
# Replaces local D1 with a copy of staging's, as a new Preview's starts. Needs `npx wrangler login` to the FRCDesign.org
# account. Thumbnails aren't copied, so cards show none locally. See docs/architecture/environments.md.
set -euo pipefail

cd "$(dirname "$0")/../.."
mkdir -p .wrangler
# The export blocks staging's D1 while it runs.
npx wrangler d1 export DB --env staging --remote --output .wrangler/staging.sql -y
npx tsx scripts/environments/copyable-dump.ts .wrangler/staging.sql
# Local D1 is replaced, not merged into: the export creates every table.
rm -rf .wrangler/state/v3/d1
npx wrangler d1 execute DB --local --file .wrangler/staging.sql
npx wrangler d1 execute DB --local --file scripts/environments/strip-staging.sql
npx wrangler d1 migrations apply DB --local
echo "Copied staging's D1 into local D1."
