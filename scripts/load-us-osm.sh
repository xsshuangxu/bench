#!/usr/bin/env bash
# Load US OSM playground SQL via a direct Postgres URI (not the SQL Editor).
# Usage: DATABASE_URL='postgresql://...' ./scripts/load-us-osm.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "Set DATABASE_URL to the Supabase Database URI (Session / direct)."
  echo "Dashboard → Project Settings → Database → Connection string."
  exit 1
fi
if ! command -v psql >/dev/null 2>&1; then
  echo "psql is required. macOS: brew install libpq && brew link --force libpq"
  exit 1
fi
shopt -s nullglob
files=("$ROOT"/supabase/seeds/us_osm_playgrounds_*.sql)
if [[ ${#files[@]} -eq 0 ]]; then
  echo "No us_osm_playgrounds_*.sql files found."
  exit 1
fi
for f in "${files[@]}"; do
  echo "loading $(basename "$f")"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"
done
echo "done"
