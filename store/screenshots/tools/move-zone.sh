#!/bin/bash
# Moves a demo account to another time zone keeping every clock time (a meal at 8:10 stays at 8:10), on the LOCAL
# database only. The time zone is what makes the time of day in the app: move the account to a zone where it is
# now the time a screenshot needs (after 5 pm for Plan tomorrow), and back.
#
#   store/screenshots/tools/move-zone.sh alex@example.com Asia/Tokyo
set -euo pipefail
EMAIL=${1:?email of the demo account}
TO=${2:?IANA time zone to move to}
DB=$(grep '^DATABASE_URL=' "$(dirname "$0")/../../../.env" | cut -d= -f2-)
case "$DB" in
  *@127.0.0.1*|*@localhost*) ;;
  *) echo "DATABASE_URL is not a local database: screenshots are made on a local copy only." >&2; exit 1 ;;
esac
psql "$DB" -q -v ON_ERROR_STOP=1 -v email="$EMAIL" -v to="$TO" <<'SQL'
begin;
create temp table moving as select id, timezone as from_zone from users where email = :'email';
update meals m set logged_at = (m.logged_at at time zone v.from_zone) at time zone :'to',
                   created_at = (m.created_at at time zone v.from_zone) at time zone :'to'
  from moving v where m.user_id = v.id;
update water_logs w set logged_at = (w.logged_at at time zone v.from_zone) at time zone :'to' from moving v where w.user_id = v.id;
update dose_logs d set taken_at = (d.taken_at at time zone v.from_zone) at time zone :'to' from moving v where d.user_id = v.id;
update symptom_logs s set logged_at = (s.logged_at at time zone v.from_zone) at time zone :'to' from moving v where s.user_id = v.id;
update users u set timezone = :'to' from moving v where u.id = v.id;
commit;
select u.timezone, to_char(now() at time zone u.timezone, 'YYYY-MM-DD HH24:MI') as now_there,
       (select string_agg(to_char(m.logged_at at time zone u.timezone, 'HH24:MI') || ' ' || m.name, ', ' order by m.logged_at)
          from meals m where m.user_id = u.id
           and (m.logged_at at time zone u.timezone)::date = (now() at time zone u.timezone)::date) as today
from users u where u.email = :'email';
SQL
