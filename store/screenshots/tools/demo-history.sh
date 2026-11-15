#!/bin/bash
# Fills a demo account's history for the screenshots, on the LOCAL database only (DATABASE_URL in .env):
#   - one more day of described meals where the sample data leaves a gap, so the streak runs unbroken;
#   - today's described meals removed (the photo meals scanned with the app replace them);
#   - sample meals dated to their own days (they are inserted at once, and the AI limit counts by created_at);
#   - 13 weeks of weigh-ins from about START kg down to END kg, with day-to-day noise.
#
#   store/screenshots/tools/demo-history.sh alex@example.com [START_KG] [END_KG]
#
# Run it after `npm run demo:account` and before scanning today's photos. Safe to run again.
set -euo pipefail
EMAIL=${1:?email of the demo account}
START=${2:-87}
END=${3:-82}
DB=$(grep '^DATABASE_URL=' "$(dirname "$0")/../../../.env" | cut -d= -f2-)
case "$DB" in
  *@127.0.0.1*|*@localhost*) ;;
  *) echo "DATABASE_URL is not a local database: screenshots are made on a local copy only." >&2; exit 1 ;;
esac
psql "$DB" -q -v ON_ERROR_STOP=1 -v email="$EMAIL" -v start="$START" -v end="$END" <<'SQL'
-- Days in the last 60 without a completed meal (the sample data skips one) get three described meals.
insert into meals (user_id, status, source, confidence, name, note, calories, protein_g, carbs_g, fat_g, fiber_g, base_nutrition, logged_at)
select u.id, 'completed', 'text', 'medium', m.name, m.note, m.cal, m.p, m.c, m.f, m.fi,
       jsonb_build_object('calories', m.cal, 'proteinG', m.p, 'carbsG', m.c, 'fatG', m.f, 'fiberG', m.fi),
       (((now() at time zone u.timezone)::date - g.d) + m.t) at time zone u.timezone
from users u
cross join generate_series(1, 60) as g(d)
cross join (values
  ('Greek yogurt with berries', 'Plain Greek yogurt with blueberries, strawberries and a little honey', 280, 18, 34, 8, 4, time '08:10'),
  ('Turkey club sandwich', 'Turkey, bacon, lettuce and tomato on toasted bread with mayo', 560, 34, 48, 24, 4, time '12:45'),
  ('Salmon with roasted vegetables', 'Baked salmon with roasted broccoli, peppers and potatoes', 570, 40, 36, 28, 7, time '19:20')
) as m(name, note, cal, p, c, f, fi, t)
where u.email = :'email'
  and g.d < (select (now() at time zone u.timezone)::date - min((x.logged_at at time zone u.timezone)::date) from meals x where x.user_id = u.id)
  and not exists (
    select 1 from meals x where x.user_id = u.id and x.status = 'completed'
      and (x.logged_at at time zone u.timezone)::date = (now() at time zone u.timezone)::date - g.d);

-- Today's described sample meals make way for the photo meals.
delete from meals m using users u
where m.user_id = u.id and u.email = :'email' and m.source = 'text' and m.image_key is null
  and (m.logged_at at time zone u.timezone)::date = (now() at time zone u.timezone)::date;

update meals m set created_at = m.logged_at, updated_at = m.logged_at
from users u where u.id = m.user_id and u.email = :'email' and m.created_at > m.logged_at;

-- Weigh-ins on about five days a week for 13 weeks, falling from :start to :end kg.
delete from weight_logs w using users u where w.user_id = u.id and u.email = :'email';
insert into weight_logs (user_id, date, weight_kg)
select u.id, (now() at time zone u.timezone)::date - d,
       round((:end + (:start - :end) * d / 91.0 + 0.35 * sin(d * 1.7) + 0.25 * sin(d * 0.45 + 1.0) - 0.15 * cos(d * 2.9))::numeric, 1)
from users u, generate_series(1, 91) as d
where u.email = :'email' and (d % 7) not in (2, 5);

select (select count(distinct (m.logged_at at time zone u.timezone)::date) from meals m where m.user_id = u.id) as days_logged,
       (select count(*) from weight_logs w where w.user_id = u.id) as weigh_ins
from users u where u.email = :'email';
SQL
