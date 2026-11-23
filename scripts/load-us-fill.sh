#!/usr/bin/env bash
# Load every fillable US inventory file via a direct Postgres URI.
# SQL Editor cannot take the 43 playground parts in one paste.
# Usage: DATABASE_URL='postgresql://...' ./scripts/load-us-fill.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "Set DATABASE_URL to the Supabase Database URI (Session / direct)."
  echo "Dashboard → Project Settings → Database → Connection string."
  echo "Do not paste that URI in chat."
  exit 1
fi
if ! command -v psql >/dev/null 2>&1; then
  echo "psql is required. macOS: brew install libpq && brew link --force libpq"
  exit 1
fi
shopt -s nullglob
files=(
  "$ROOT"/supabase/seeds/us_osm_playgrounds_*.sql
  "$ROOT"/supabase/seeds/us_osm_indoor_*.sql
  "$ROOT"/supabase/seeds/us_indoor_operator.sql
  "$ROOT"/supabase/seeds/ie_west_indoor.sql
  "$ROOT"/supabase/seeds/la_indoor_operator.sql
  "$ROOT"/supabase/seeds/us_osm_street_locators_*.sql
  "$ROOT"/supabase/migrations/0014_sf_labels_search.sql
)
if [[ ${#files[@]} -lt 40 ]]; then
  echo "Expected playground parts 01–43+. Found ${#files[@]} files."
  exit 1
fi
for f in "${files[@]}"; do
  echo "loading $(basename "$f")"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"
done
echo "done"
echo "Check:"
psql "$DATABASE_URL" -c "select count(*)::int as all_active from public.venues where is_active;"
psql "$DATABASE_URL" -c "select count(*)::int as sf_city_pads from public.venues where is_active and ST_Intersects(location::geometry, ST_SetSRID(ST_MakeEnvelope(-122.514, 37.708, -122.357, 37.832, 4326), 4326));"
