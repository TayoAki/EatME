# Demo data and capturing the real app

Screenshots must show the real app (2.3.3), so every pixel inside the phone comes from the app running against a
real server, with a fictional person whose history makes the screens look lived-in. For an Expo app the fastest
route in a cloud container (no simulator) is the web build in Playwright's Chromium, set up to look exactly like
the phone.

## The phone's screen in Chromium

- **Size**: the 6.9" iPhones (16/17/18 Pro Max, Air) are 440 × 956 points at 3×: a Playwright context with
  `viewport: { width: 440, height: 956 }, deviceScaleFactor: 3` gives 1320 × 2868 px, the App Store's 6.9" size.
- **Safe areas**: on the phone the app draws under a 62 pt status bar and above a 34 pt home indicator. Emulate
  them so every screen sits where it does on iOS:
  - CDP `Emulation.setSafeAreaInsetsOverride` with `{ top: 62, topMax: 62, bottom: 34, bottomMax: 34, left: 0,
    leftMax: 0, right: 0, rightMax: 0 }` (Chromium 13x+);
  - and `viewport-fit=cover` on the page's viewport meta (an init script that patches it as soon as it exists).
    Without it `env(safe-area-inset-*)` stays 0. `react-native-safe-area-context` reads the insets on mount.
- **Status bar**: the web build has none; the composer draws one over the top 62 pt (time, signal, Wi-Fi,
  battery) and the home indicator at the bottom (`design.md`).
- **Tab bar**: Expo Router's native tabs render as a web pill; hide it (`display: none` on its fixed ancestor).
  iOS shows its own.
- **Time of day** comes from the account's time zone (server) and the context's `timezoneId` (browser). Pick a zone
  where it is now the time the screenshot should show (3:45 pm for a day with breakfast and lunch logged, after
  5 pm for evening-only cards). To move an account between zones keeping wall-clock times, convert every
  timestamp: `logged_at = (logged_at at time zone '<from>') at time zone '<to>'` and set the user's zone.

## The camera

Chromium's fake camera plays a Y4M file:

```bash
.claude/skills/app-store-screenshots/scripts/make_feed.sh photo.jpg camera.y4m     # 1440 x 1920, 2 s
```

Launch with `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream
--use-file-for-fake-video-capture=camera.y4m` and grant `permissions: ['camera']`. `expo-camera` on web shows it
with `object-fit: cover`, like the phone: a 3:4 portrait photo fills the screen with its sides cut, so center the
food. The camera screen is also where the gallery button lives, so give the feed to any flow that starts there.

## Photos the app stores

Apps that keep photos in S3 need a bucket the browser can read. `scripts/s3_stand_in.cjs` is a 60-line path-style
S3 (PUT, GET, HEAD, DELETE, ListObjectsV2; signatures ignored; 127.0.0.1 only):

```bash
node .claude/skills/app-store-screenshots/scripts/s3_stand_in.cjs /tmp/s3 9000 &
S3_ENDPOINT=http://127.0.0.1:9000 S3_BUCKET=demo S3_PATH_STYLE=true S3_ACCESS_KEY_ID=local S3_SECRET_ACCESS_KEY=local \
  npx expo start --web
```

Signed GET links point at the stand-in, so images load with no interception.

## The demo person

- Create them the app's own way (a demo-account script, or sign-up + onboarding), on a **local** database. Never
  touch production for screenshots.
- **Scan the photos for real**: open the scan screen, pick the photo in the gallery (Playwright's `filechooser`),
  analyze it, wait for the result. The numbers on the screenshots are then the app's own; a meal typed into the
  database by hand is not the app in use. Afterwards set the meal's time in SQL, and its portion with the app's
  own buttons.
- Fill the history the screens need: weeks of logged days (a streak needs an unbroken run), a weight trend with
  day-to-day noise, a mode switched on through the app's API.
- Sample data inserted in one go has `created_at = now()` for every row: rate limits that count recent rows (an
  AI-scans-per-day cap) then refuse the first real scan. Set `created_at = logged_at`.

## Waiting for the right moment

- The Expo dev server keeps a connection open: `waitForLoadState('networkidle')` can hang. Cap it (6 s) and wait for
  the text the screen needs instead.
- Wait for images on screen, but give up after a few seconds: lazy images off screen never load.
- React Native Web renders `accessibilityLabel` as `aria-label` (use `getByLabel`), `Text` as `div`; the same label
  can exist on a hidden screen in the stack, so click the first **visible** match.
- Dismiss one-off cards (offers, check-ins) the way a person would ("Not now"); they come back in every new
  browser context.
- Close each capture's browser; one context per screen keeps state from leaking.

## Callout crops

A callout is a crop of a capture, in points. Measure cards from the DOM instead of guessing: find the element with
the text, walk up to the nearest ancestor with a border or a fill and a radius of 12 pt or more, and record its
`getBoundingClientRect()` (the EatME capture tool writes these as `<screen>.boxes.json`).
