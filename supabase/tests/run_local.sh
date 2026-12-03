#!/usr/bin/env bash
# ============================================================================
# Suite RLS del portal del prestador (TER-36)
# ----------------------------------------------------------------------------
# Crea un clúster Postgres TEMPORAL (initdb en un directorio temporal, solo
# socket Unix, puerto libre), simula lo mínimo de Supabase, aplica la migración
# DOS veces (comprueba que es idempotente), corre rls_portal.sql y lo borra todo.
# Sale con código 0 solo si todas las pruebas pasan.
#
# Uso:   bash supabase/tests/run_local.sh
# Requiere Postgres instalado (Homebrew: `brew install postgresql@17`). No usa
# Docker, no toca ninguna base real y no necesita credenciales.
# ============================================================================
set -euo pipefail

# En macOS, Postgres exige una configuración regional válida para arrancar.
export LC_ALL="${LC_ALL:-en_US.UTF-8}"

AQUI="$(cd "$(dirname "$0")" && pwd)"
# MIGRACION se puede sobrescribir (p. ej. para probar que la suite detecta una migración debilitada).
MIGRACION="${MIGRACION:-$AQUI/../migrations/20261201000000_portal_prestador.sql}"

# Busca los binarios de Postgres (PATH, Homebrew en Apple Silicon o Intel).
buscar() {
  local nombre="$1" c
  if command -v "$nombre" >/dev/null 2>&1; then command -v "$nombre"; return 0; fi
  for c in /opt/homebrew/bin /opt/homebrew/opt/postgresql@17/bin /opt/homebrew/opt/postgresql@16/bin /usr/local/bin /usr/local/opt/postgresql@17/bin /usr/lib/postgresql/*/bin; do
    [ -x "$c/$nombre" ] && { echo "$c/$nombre"; return 0; }
  done
  echo "No encuentro '$nombre'. Instala Postgres (brew install postgresql@17)." >&2
  return 1
}
INITDB="$(buscar initdb)"; PG_CTL="$(buscar pg_ctl)"; PSQL="$(buscar psql)"

TMP="$(mktemp -d "${TMPDIR:-/tmp}/rls-portal.XXXXXX")"
cleanup() {
  "$PG_CTL" -D "$TMP/datos" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
trap cleanup EXIT

# Puerto libre (el servidor solo escucha en un socket Unix dentro de $TMP; el puerto
# solo da nombre al socket, pero así no choca con otro Postgres).
PUERTO="$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')"

echo "== Clúster temporal en $TMP (puerto $PUERTO)"
"$INITDB" -D "$TMP/datos" -U postgres --auth=trust -E UTF8 --no-locale >/dev/null
"$PG_CTL" -D "$TMP/datos" -l "$TMP/postgres.log" -w \
  -o "-p $PUERTO -k $TMP -c listen_addresses='' -c fsync=off -c full_page_writes=off" start >/dev/null

# client_min_messages=warning: sin los NOTICE de "ya existe, se omite" de la 2.ª aplicación.
export PGOPTIONS="-c client_min_messages=warning"
psql_() { "$PSQL" -X -q -v ON_ERROR_STOP=1 -h "$TMP" -p "$PUERTO" -U postgres -d postgres "$@"; }

echo "== Simulación mínima de Supabase"
psql_ -f "$AQUI/supabase_minimo.sql" >/dev/null

echo "== Migración (1.ª aplicación)"
psql_ -f "$MIGRACION" >/dev/null
echo "== Migración (2.ª aplicación: debe ser idempotente)"
psql_ -f "$MIGRACION" >/dev/null

echo "== Pruebas de RLS"
psql_ -f "$AQUI/rls_portal.sql"
