# Store rules for screenshots

Checked 14 November 2026. Apple and Google change sizes and wording; before relying on a number, re-check the
source: <https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications> and Play Console
help → "Add preview assets to showcase your app". The `app-store-review` skill has the full guideline texts.

## Apple: files

| Slot | Portrait sizes accepted | Notes |
| --- | --- | --- |
| iPhone 6.9" | 1320 × 2868, 1290 × 2796, 1260 × 2736 | Enough on its own: smaller iPhones are scaled from it |
| iPhone 6.5" | 1284 × 2778, 1242 × 2688 | Required only without a 6.9" set; some version pages show this slot first |
| iPad 13" | 2064 × 2752, 2048 × 2732 | Only if the app runs on iPad (`supportsTablet: false` = none) |

- 1 to 10 per slot and language, PNG or JPEG, RGB **without alpha** (refused since 8 July 2026).
- A slot takes only its own sizes: a 6.5" file dropped in a 6.9" slot gets "File dimensions are invalid".
- Screenshots can change only while the version is editable (Prepare for Submission, Rejected, Metadata Rejected,
  Developer Rejected, Invalid Binary). A new version starts with a copy of the previous one's.

## Apple: content (App Review Guidelines 2.3)

| Rule | What it means for the images |
| --- | --- |
| 2.3.3 | The app in use, not title art or a splash screen; text and image overlays are allowed. Everything inside the phone comes from the app; callouts and labels repeat what the app shows |
| 2.3.1(a) | Taken with the store build's feature flags: a card that only exists behind a flag the reviewed build doesn't have is a mismatch |
| 2.3.2 | Mark every feature that needs a purchase (a Premium pill), including a paid card visible on another screenshot |
| 2.3.7 | No prices, costs, savings or "free"; no other apps' names; nothing that isn't specific to the image |
| 2.3.8 | Suitable for 4+ even if the app is 17+/18+: no alcohol, needles, blood, bodies, extreme dieting |
| 2.3.10 | No other platforms: no Android phones, no "also on Google Play" |
| 2.5.1 / HIG | No Health app screens; say "Apple Health", never "HealthKit" |
| FTC (US) | No "#1", "best" or "as seen on" without proof; no invented reviews or testimonials (16 CFR 465); demo data must be presented as the app's UI, not as someone's results |

## Frames

- **Apple's bezels** (Apple Design Resources) come with a license that allows them "solely for creating mock-ups of
  user interfaces designed for use in software products that run only on Apple's macOS, iOS, watchOS, tvOS, and/or
  visionOS operating system software", including "in screen shots". It forbids mock-ups of products "running on
  any non-Apple operating system software" and redistribution. So: only for Apple-only apps, used unaltered, and
  never committed to a repository.
- **Our own plain frame** (a dark rim around the rounded screen, no Dynamic Island, buttons or Apple product
  details) isn't Apple's artwork; it is the same as showing the screen as a rounded card. Default to it for any app
  that also ships on Android.
- Apple's marketing guidelines want copy beside an Apple product image, not on it; that applies to the bezel only.

## Google Play: files and content

- Phone screenshots: 2 to 8, JPEG or 24-bit PNG without alpha, each side 320 to 3840 px, and the long side at most
  twice the short one. iPhone images (1320 × 2868 is 2.17:1) are refused: make 9:16 images (1080 × 1920) from the
  Android app. Four or more at 1080 px or above for Google's recommendations.
- Feature graphic 1024 × 500 (JPEG or 24-bit PNG, no alpha) is required.
- The metadata policy bans performance or ranking claims ("#1", "best", "top"), prices and promotions ("free",
  "sale"), calls to action ("download now") and other apps' names in the graphics too.
- Show Android UI (an Android status bar and navigation), not iOS chrome.

## Upload errors

| Message | Cause | Fix |
| --- | --- | --- |
| File dimensions are invalid | The file is a size the slot doesn't take, usually a file from the other size folder | Re-send those files with the size in the name; drop the matching ones |
| Images can't contain alpha channels or transparencies | PNG with alpha | Flatten (`convert in.png -background '#000' -alpha remove -alpha off PNG24:out.png`) |
| You can't add more than 10 | The previous version's screenshots are still in the slot | Delete them first |
| Screenshots can't be edited | The version is live or in review | Create the next version (+ next to "iOS App") |
