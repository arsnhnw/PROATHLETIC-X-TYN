#!/usr/bin/env bash
# Applies all migrations + seed to a throwaway PostgreSQL database and runs the
# security / checkout tests. Usage: PGHOST=... PGPORT=... PGUSER=postgres supabase/tests/run.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
P="psql -v ON_ERROR_STOP=1 -q -X"
$P -c "drop database if exists tp_test" -c "create database tp_test" >/dev/null
$P -d tp_test -f supabase/tests/supabase_stubs.sql >/dev/null
for f in supabase/migrations/*.sql; do $P -d tp_test -f "$f" >/dev/null 2>&1 || { echo "FAILED: $f"; $P -d tp_test -f "$f"; exit 1; }; done
$P -d tp_test -f supabase/seed.sql >/dev/null
# the media-only seed (films + placeholder partners for existing projects) must apply cleanly on top
$P -d tp_test -f supabase/seed-media.sql >/dev/null
# migrations must be re-runnable
for f in supabase/migrations/*.sql; do $P -d tp_test -f "$f" >/dev/null 2>&1 || { echo "NOT IDEMPOTENT: $f"; exit 1; }; done
$P -d tp_test -f supabase/tests/tests.sql
