# Weight Class (this repository)

The app is EatME in code and **Weight Class** everywhere a person reads it. Everything for its screenshots lives
in `store/screenshots/`: the images (`ios-6.9/`, `ios-6.5/`), the README (captions, how they were made, photo
credits, rules) and the tools. Keep the README, `store/README.md` (version page row and the version's checklist)
and `.claude/skills/app-store-review/references/eatme.md` (item 7) in step with every new set.

## The tools

| File | What it does |
| --- | --- |
| `tools/capture.cjs` | The app screens from the local web build at 440 × 956 pt @3x with the safe areas emulated: `scan-result` (logs a meal from `PHOTO` with the AI), `camera` (`FEED`), `meal` and `meal-items` (`MEAL`), `home`, `home-meals`, `home-glp1`, `flamie`, `glp1`, `what-to-order`, `plan`, `weight`, `calm`, `search`. Writes `<screen>.boxes.json` for some, to measure callout crops |
| `tools/compose.cjs` | `SPECS` holds every image: capture, status bar time, colors, headline, the line under it, callouts, food labels. Writes both sizes without alpha. `--frame apple --bezel <png>` swaps in Apple's bezel (see `rules.md` → Frames before using it) |
| `tools/demo-history.sh <email>` | After `npm run demo:account`: fills the streak's gap, removes today's described meals, dates sample meals to their own days, adds 13 weeks of weigh-ins. Local database only |
| `tools/move-zone.sh <email> <zone>` | Moves the account to another time zone keeping clock times (for the evening's Plan tomorrow, and back) |
| `tools/api.cjs <METHOD> <path> [json]` | Calls the API as the demo account: AI consent, GLP-1 mode, calm mode |

## A new set, step by step

1. **Local services**: `service postgresql start` and `npm run db:migrate` (`.env`'s `DATABASE_URL` must point at
   127.0.0.1; never production). Then the photo store and the dev server with the production flags (check
   `https://api-production-174d.up.railway.app/api/features`):

   ```bash
   node .claude/skills/app-store-screenshots/scripts/s3_stand_in.cjs /tmp/s3 9000 &
   S3_ENDPOINT=http://127.0.0.1:9000 S3_BUCKET=demo S3_PATH_STYLE=true S3_ACCESS_KEY_ID=local \
     S3_SECRET_ACCESS_KEY=local FOOD_QUALITY_TAG=true FOLLOW_UP_QUESTION=true npx expo start --web
   ```

   Payments stay off locally, so Premium screens open as for a subscriber; mark them with the Premium pill.
2. **The demo person**: `npm run demo:account -- --email alex.N@example.com --time-zone <zone> --days 45 > out.txt`
   with a zone where it's about 3:45 pm now. The password is printed once: keep it in a scratch file, never print
   or commit it. Then `tools/demo-history.sh <email>` and
   `api.cjs PATCH /api/me '{"aiConsent":true,"aiConsentVersion":2}'`.
3. **Meals with photos** (`photos.md` for choosing them): `capture.cjs <dir> scan-result` with `PHOTO=breakfast.jpg`,
   then the lunch; each prints its meal id. Fix a portion on the meal screen (`0.5 times the portion` button) when
   the day would go over target, then set the times in SQL
   (`update meals set logged_at = (current_date + time '12:40') at time zone '<zone>' where id = '<id>'`).
4. **States**: GLP-1 mode with `api.cjs PUT /api/glp1` (weekly `semaglutide_injection` pen, `doseWeekday: 1`),
   doses with `POST /api/glp1/doses` (`date`, `doseLabel: "1 mg"`, `site`, `side`) and counts with
   `PUT /api/glp1/supply`; calm mode with `PATCH /api/me '{"preferences":{"calmMode":true}}'`. Take Home, its meal
   list, Flamie and calm with GLP-1 off (save `users.glp1`, set it to null, restore it after) and `home-glp1`,
   `glp1` with it on.
5. **Capture** (commands in `store/screenshots/README.md`), then `move-zone.sh <email> <evening zone>` and capture
   `plan`, and move back.
6. **Compose**: `node store/screenshots/tools/compose.cjs --app <dir>`; adjust `SPECS` (copy, crops from the
   boxes files, label positions from the meal photo) and look at the contact sheet.
7. **Check and deliver**: `check_shots.py` for both folders, update the docs above, commit, push, send previews
   and the zip (`package_upload.py`).

## Things this app has learned the hard way

- The AI limit (50 scans in 24 hours) counts meals by `created_at`; the demo script inserts a month at once, so the
  first scan is refused until `demo-history.sh` dates them.
- The weekly check-in offer ("Want Weight Class to fine-tune your target…") comes back in every new browser
  context: press "Not now" before capturing Home.
- Plan tomorrow shows "Groceries: …" and "Set a budget" under the totals, and its Swap sheet shows a meal's cost
  ("about $5.10"): cover the first with the callout, never use the second (`BUDGET-PLANS.md` §7).
- The calm-mode streak pill reads "45 days logged", not "day streak".
- Home only shows the evening Plan tomorrow card from 5 pm; What to order phrases dishes by what's left for the
  next meal, so capture it at the time the caption implies.
- Words never on an image (AGENTS.md): healthy, guilt free, safe, accurate, verified. "Weight Class", never EatME.

## The current set (1.2, 14 November 2026)

| File | Phone shows | Callout or labels |
| --- | --- | --- |
| 01-snap | `camera` (poke bowl feed) | The AI's result card from `scan-result` |
| 02-estimate | `meal` (the poke bowl) | Four food labels from the meal's Foods list |
| 03-glp1 | `home-glp1` | Pens & vials card from `glp1` |
| 04-flamie | `flamie` (45-day Bonfire) | none |
| 05-home | `home` | The two meal cards from `home-meals` |
| 06-what-to-order (Premium) | `what-to-order` (Cava) | The "left today" card, over itself |
| 07-plan-tomorrow (Premium) | `plan` (7:05 pm) | Breakfast and lunch rows, covering the grocery line |
| 08-weight | `weight` | The chart, over itself |
| 09-calm | `calm` | The "On your way" card, over itself |
| 10-search | `search` | none |
