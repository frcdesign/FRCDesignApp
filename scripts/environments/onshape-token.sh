#!/usr/bin/env bash
# Writes ONSHAPE_ACCESS_TOKEN=<token>, the owner's Onshape access token from staging, to FILE (default: the workflow's
# $GITHUB_ENV), and masks it in the log. Needs CI_SECRET. See docs/architecture/environments.md, "CI's Onshape token".
#
#     scripts/environments/onshape-token.sh [FILE]
set -euo pipefail

STAGING_URL="${STAGING_URL:-https://staging.frcdesign.org}"
: "${CI_SECRET:?set CI_SECRET}"

body=$(mktemp)
status=$(curl -sS -o "$body" -w '%{http_code}' -X POST -H "Authorization: Bearer $CI_SECRET" \
    "$STAGING_URL/api/ci/onshape-token")
if [ "$status" != 200 ]; then
    message=$(node -e 'try { console.log(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).message) } catch { console.log("") }' "$body")
    echo "::error::Staging gave no Onshape token ($status). ${message:-Sign in on staging again, as the owner.}"
    exit 1
fi
token=$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).accessToken)' "$body")
expires=$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).expiresAt)' "$body")
rm -f "$body"
echo "::add-mask::$token"
out="${1:-${GITHUB_ENV:?pass a file, or run in a workflow}}"
echo "ONSHAPE_ACCESS_TOKEN=$token" >> "$out"
echo "ONSHAPE_ACCESS_TOKEN_EXPIRES_AT=$expires" >> "$out"
