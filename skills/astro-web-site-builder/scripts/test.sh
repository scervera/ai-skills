#!/usr/bin/env bash
# Generates sites from the template, with and without the blog, and runs their checks.
# Works in a temporary folder that it deletes afterwards. Deploys nothing.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
export WRANGLER_SEND_METRICS=false

node --check "$here/fetch-site.mjs"
cat > "$work/plain.json" <<'J'
{ "name": "Tom & Ana's \"Place\"", "description": "Quotes \" and <tags> & more." }
J
cat > "$work/blog.json" <<'J'
{ "name": "Example", "description": "With a domain.", "host": "www.example.com", "redirectHosts": ["example.com"], "contactEmail": "hello@example.com" }
J

for kind in plain blog; do
  echo "== $kind"
  flag=""; [ "$kind" = blog ] && flag="--blog"
  node "$here/create.mjs" --dir "$work/$kind" --answers "$work/$kind.json" $flag
  cd "$work/$kind"
  npm ci --silent
  if [ "$kind" = blog ]; then sed -i.bak 's/draft: true/draft: false/' src/content/blog/first-post.md && rm src/content/blog/*.bak; fi
  npm run verify > verify.log 2>&1 || { cat verify.log; exit 1; }
  if node scripts/check-site.mjs --strict > /dev/null 2>&1; then echo "FAIL  --strict accepted placeholders"; exit 1; fi
  if node "$here/create.mjs" --dir "$work/$kind" --answers "$work/$kind.json" 2> /dev/null; then echo "FAIL  overwrote a project"; exit 1; fi
  echo "ok    $kind"
done
[ -f "$work/blog/dist/blog/first-post.html" ] || { echo "FAIL  the post wasn't built"; exit 1; }
echo "All passed"
