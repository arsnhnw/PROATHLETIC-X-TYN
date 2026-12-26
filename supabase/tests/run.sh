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
# …and the newest one on its own as well (existing projects paste just that file)
$P -d tp_test -f supabase/migrations/20261226000010_whatsapp_requests.sql >/dev/null 2>&1 || { echo "NOT IDEMPOTENT ON ITS OWN: 010"; exit 1; }
$P -d tp_test -f supabase/tests/tests.sql
# the one-file setup (supabase/setup-all.sql) must work on a brand-new database too
$P -c "drop database if exists tp_setup" -c "create database tp_setup" >/dev/null
$P -d tp_setup -f supabase/tests/supabase_stubs.sql >/dev/null
$P -d tp_setup -f supabase/setup-all.sql >/dev/null 2>&1 || { echo "FAILED: supabase/setup-all.sql"; exit 1; }
[ "$($P -At -d tp_setup -c "select count(*) from public.products")" -gt 0 ] || { echo "FAILED: setup-all.sql loaded no products"; exit 1; }
echo "setup-all.sql OK"
# …and so must the same setup split into parts (supabase/setup/1-…, 2-…, …), run in order
$P -c "drop database if exists tp_setup" -c "create database tp_setup" >/dev/null
$P -d tp_setup -f supabase/tests/supabase_stubs.sql >/dev/null
for f in $(ls supabase/setup/*.sql | sort -V); do $P -d tp_setup -f "$f" >/dev/null 2>&1 || { echo "FAILED: $f"; exit 1; }; done
[ "$($P -At -d tp_setup -c "select count(*) from public.products")" = "$($P -At -d tp_test -c "select count(*) from public.products where slug not like 'test-%'")" ] || { echo "FAILED: split setup product count"; exit 1; }
echo "supabase/setup parts OK"
