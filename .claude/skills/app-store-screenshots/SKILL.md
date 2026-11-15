---
name: app-store-screenshots
description: Research, design, capture and ship App Store (and Google Play) screenshots that sell the app honestly - study what competitors' listings do, find licensed (CC0) photos, fill a demo account, capture the real app (Expo web build with the iPhone's safe areas and a fake camera), compose captioned images with a phone frame, zoomed callouts and food labels, check them against App Review rules, export the exact sizes without alpha, and walk the owner through the upload. Use this whenever store images come up, even if the user never says "screenshots" - "make our screenshots better", "make them look like Cal AI", "headshots", "listing images", "store images", retaking screenshots after a screen changed or for a new version, researching competitors' screenshots, finding food photos for the listing, Google Play phone screenshots, or an upload error such as "File dimensions are invalid".
---

# App Store screenshots that sell

Most people decide from the first three screenshots in search results, seen at thumbnail size, and Apple rejects
screenshots that don't show the real app (2.3.3). The sets that win (studied November 2026: Cal AI,
MyFitnessPal, Lose It!, MacroFactor, Foodvisor, SnapCalorie) do four things: real, appetizing content instead of
placeholders, one short headline big enough to read in search results, the app in a phone, and one part of the
screen shown bigger. This skill gets both: images that look like the best listings, made only from real screens
of the real app with real data.

For this repository (EatME, sold as Weight Class) read `references/eatme.md` first: the tools already exist
(`store/screenshots/tools/`), and it has the demo account, the commands and the current set. For another app,
follow the same steps and write a `references/<app>.md` like it.

## The workflow

| Step | What you do | Read / run |
| --- | --- | --- |
| 1. Research | Look at the top apps' current screenshots side by side; note what works and what not to copy | `references/research.md`, `scripts/competitor_shots.py` |
| 2. Plan | Write the set as a table (file, headline, line under, screen, account state, callout) and show it before capturing | [Plan the set](#plan-the-set) |
| 3. Photos | Find licensed photos (CC0 or public domain) that make the screens look alive; record credits | `references/photos.md`, `scripts/find_photos.py` |
| 4. Demo data | A fictional person with history: meals scanned for real, a streak, trends, the paid features opened | `references/capture.md` (and the app's reference) |
| 5. Capture | The real app at the phone's exact size with its safe areas, the camera fed a photo | `references/capture.md`, `scripts/s3_stand_in.cjs`, `scripts/make_feed.sh` |
| 6. Compose | Background, headline, phone, status bar, callouts, labels; export both sizes | `references/design.md` |
| 7. Check | Sizes, alpha, count, then every rule, image by image | `references/rules.md`, `scripts/check_shots.py` |
| 8. Deliver | Commit, send previews, zip both sizes, give the upload steps | [Deliver](#deliver-and-upload), `scripts/package_upload.py` |

Show the owner something early: the research sheet after step 1, the plan after step 2, two composed
screenshots before doing all ten. Redirecting then is cheap; after ten images it isn't.

## Plan the set

- **Up to 10.** The first three carry what makes the app different (they're what search results show); then the
  other features; Premium ones get a Premium pill, and no paid card may appear unmarked on another screenshot.
- **One idea per image.** A headline of two lines, about 16 characters per line at the size that reads in search
  results, with one accent word; one or two lines under it. Concrete and checkable ("See what's left today"),
  never "#1", "best", "accurate", health claims or anything the app can't back up.
- **Each image is a real screen in a real state.** Note the account state it needs (a streak, a mode switched on,
  the evening for an evening-only card) so step 4 can create it.
- **Callouts and labels repeat the app.** A callout is a card cut from a real screen and shown bigger; a food label
  repeats a line the app shows (name, grams, calories). Nothing on the image the app doesn't say.
- **Pick the frame.** Default: our own plain phone frame (a dark rim, no Dynamic Island or buttons). Apple's
  bezels are only licensed for apps that run only on Apple platforms (`references/rules.md` → Frames).

## Deliver and upload

1. Run `scripts/check_shots.py <folder> --slot 6.9` (and `--slot 6.5`) and fix every failure.
2. Update the app's screenshot README (captions, how they were made, photo credits) and its review reference,
   commit, push, and send the owner a contact sheet plus the first two at full size.
3. Package with `scripts/package_upload.py`: one zip, a folder per size, files numbered in upload order.
4. Tell the owner, in plain steps: App Store Connect → the app → the **new version** (create it with the + next to
   "iOS App"; a live version's screenshots are locked) → Previews and Screenshots → iPhone → remove the old ones →
   drag 01 to 10 from the folder that matches the slot's label (6.9" or 6.5") → Save. Upload them only to the
   version whose build has those features, and submit them together.
5. Upload errors:
   - **"File dimensions are invalid"**: those files came from the other size folder (each slot takes one size).
     Send just those files again with the size in the name (`07-plan-6.5in-1284x2778.png`).
   - **Alpha or transparency**: flatten (the composer writes PNG24; `check_shots.py` catches it).
   - **Too many**: the old screenshots are still in the slot; the limit is 10.
6. Google Play is a separate set: phone screenshots at most 2:1 (an iPhone image at 1320 × 2868 is 2.17:1 and is
   refused), from the Android app (`references/rules.md` → Google Play).

## Rules that are never bent

- Only the real app, with the store build's feature flags, a fictional demo person, and numbers the app produced.
- No prices, costs or savings; no ratings, reviews, testimonials, press logos, "#1" or competitor names; no other
  platforms; nothing unsuitable for 4+ (alcohol, needles, body photos).
- Only photos whose license allows it (CC0 or public domain), checked on the source page and credited in the
  README; no recognizable people, brand names or logos.
- Apple's bezel files are never committed, and never used for an app that also runs on Android.
- Exact sizes, no alpha, at most 10 per size.
