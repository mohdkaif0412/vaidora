#!/bin/sh
# Rebuilds the local database, but refuses if it holds accounts other than test ones.
n=$(docker exec supabase_db_vaidora psql -U postgres -Atc "select count(*) from auth.users where email not like '%@test.local'") || exit 1
if [ "$n" != "0" ] && [ "$1" != "--force" ]; then
  echo "Stopped: the local database has $n real account(s). Run with --force to erase them."; exit 1
fi
exec npx supabase db reset
