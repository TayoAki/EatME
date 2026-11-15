# Researching competitors' screenshots

The goal is a short list of what the strongest listings in the category do, seen at the size people see them,
plus the things not to copy. Twenty minutes of this beats any amount of guessing.

## Get the screenshots

`scripts/competitor_shots.py` uses Apple's public iTunes Search and Lookup APIs (no key needed):

```bash
python3 -I .claude/skills/app-store-screenshots/scripts/competitor_shots.py \
  --term "calorie counter" --term "macro tracker" --limit 6 --out /tmp/research
python3 -I .claude/skills/app-store-screenshots/scripts/competitor_shots.py --id 6480417616 --out /tmp/research
```

It writes `apps.json` (name, id, rating count, version date, screenshot URLs), downloads each app's screenshots
into `img/`, and makes one contact sheet per row of four apps (`sheet-1.jpg`, …) with ImageMagick. Look at the
sheets, not the files one by one: the side-by-side view is what a shopper sees.

- Search by the words people type (`calorie counter`, `food scanner`), not only by the names you know; the top
  results by rating count are the listings Apple shows most.
- The Lookup API returns only the first few iPhone screenshots of the current version, which are the ones that
  matter. `--size 460x996` (default) is enough to judge; ask for a larger size only to read small text.
- Screenshots change with every update; date the research (`research/` or the screenshot README).

## What to note for each app

| Note | Why it matters |
| --- | --- |
| Background (color, photo, gradient) and whether the set reads as one system | A consistent system makes a swipe through the set feel designed |
| Headline: words, length, weight, size, position | The first three must read in search results |
| What the first three show | That's the pitch for people who never open the listing |
| The phone: frame or none, size, cropped or whole | Bigger UI reads better; frames have license rules |
| Callouts: zoomed cards, labels on photos, chips | The trick that makes small UI readable |
| Real content: food photos, charts with data, people | Empty placeholders lose to real content every time |
| Claims: "#1", ratings, press logos, testimonials | Note them to avoid them (`rules.md`) |

## Calorie trackers, November 2026

| App | What stands out | Take | Leave |
| --- | --- | --- | --- |
| Cal AI | Dark charcoal background, white two-line headline, iPhone in a frame, one card zoomed out of the phone (calories left), a real pancake photo in the scanner, labels on the photo ("Blueberries 8") | Dark background, the zoomed card, a real photo in the camera, labels with numbers | |
| MyFitnessPal | Full-bleed salad photo behind the headline, macro chips on the photo, "The #1 Food & Nutrition Tracking App" | Chips with numbers on food | "#1" (needs proof; Apple and the FTC) |
| Lose It! | Navy, a "#1 Weight Loss Tracker" title, "As seen on" press logos, food photos in rounded tiles | The labels on a scanned plate | "#1", press logos |
| MacroFactor | Black, huge all-caps headlines, one big product photo on the first image | Few words, very big | |
| Foodvisor | Pastel illustrations, a testimonial card, award laurels | | Testimonials (16 CFR 465 if not real and typical), laurels |
| SnapCalorie | Dark gradient with an orange glow, phones tilted, a photo journal of real meals | The glow behind the phone, real meal photos everywhere | |

The common thread: real food on screen, a dark or bold background, big short headlines, and one element enlarged.
Weight Class's 1.2 set (`store/screenshots/`) took exactly those and left the claims.
