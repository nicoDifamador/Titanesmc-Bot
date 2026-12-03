#!/usr/bin/env bash
set -euo pipefail

: "${DB_HOST:?DB_HOST is required}"
: "${DB_PORT:?DB_PORT is required}"
: "${DB_NAME:?DB_NAME is required}"
: "${DB_USER:?DB_USER is required}"
: "${DB_PASSWORD:?DB_PASSWORD is required}"
: "${1:?Usage: scripts/restore-mariadb.sh path/to/backup.sql}"

backup_file="$1"
test -f "$backup_file" || { printf 'Backup file not found: %s\n' "$backup_file" >&2; exit 1; }
printf 'Restoring %s into %s@%s:%s/%s\n' "$backup_file" "$DB_USER" "$DB_HOST" "$DB_PORT" "$DB_NAME"
MYSQL_PWD="$DB_PASSWORD" mariadb \
  --host="$DB_HOST" \
  --port="$DB_PORT" \
  --user="$DB_USER" \
  "$DB_NAME" < "$backup_file"
