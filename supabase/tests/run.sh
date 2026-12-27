#!/usr/bin/env bash
# Kör migreringen och säkerhetstesterna mot en tillfällig lokal databas.
# Kräver lokal Postgres och att psql får skapa databaser (PGHOST/PGUSER).
set -euo pipefail
cd "$(dirname "$0")"
DB="fotboll_test_$$"
createdb "$DB"
trap 'dropdb "$DB"; psql -q -d postgres -c "drop role if exists anon, authenticated, service_role"' EXIT
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f baseline.sql
for f in ../migrations/*.sql; do psql -q -1 -v ON_ERROR_STOP=1 -d "$DB" -f "$f"; done
psql -q -t -v ON_ERROR_STOP=1 -d "$DB" -f security.sql | grep -E 'ok|FEL'
