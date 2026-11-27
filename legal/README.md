# Weight Class website: landing page + legal pages

Static site for Weight Class (the app was called EatME until 2026-09-28): the landing page, the Privacy Policy and the Terms of Service that the app links to, the
account deletion page and the Consumer Health Data Privacy Policy. Plain HTML and one stylesheet: no build step, no
cookies, no analytics, no external requests; the only JavaScript is the deletion form on `delete-account.html`, which
posts to `/api/account/delete` on the same server.
It is served by the app's server on Railway (`server/index.mjs`), the same server that runs the API.

| File | What it is |
| --- | --- |
| `index.html` | Landing page (`/`) |
| `privacy.html` | Privacy Policy (`/privacy`) |
| `terms.html` | Terms of Service (`/terms`) |
| `delete-account.html` | Delete your account (`/delete-account`): in the app, with email + password on the page, or by email (Google Play's deletion link) |
| `health-data.html` | Consumer Health Data Privacy Policy (`/health-data`, Washington My Health My Data Act), linked on its own from the homepage footer |
| `support.html` | Support (`/support`): contact details (Apple wants them behind the App Store Support URL), Weight Class Premium, cancelling, refunds and restoring, account, Apple Health, how the estimates work, and the methods and sources behind the numbers (`/support#sources`, linked from the app's plan screen) |
| `404.html` | Not-found page, served for unknown URLs (uses root-relative paths) |
| `home.css` | The landing page's styles (rebuilt 27 October 2026 from `SITE_SPEC.md`) |
| `style.css` | The legal pages' styles, using the app's colors and radii |
| `site.css` | The blog's and the restaurant pages' styles on top of `style.css`: tables of numbers, the post list, the app's call to action |
| `SITE_SPEC.md` | The landing page's specification: tokens, sections, copy and the checks before shipping (not served) |
| `images/` | Logo, app icon (also the favicon), phone mockups (`phone-*.png`) and the social preview (`og.png`, 1200 × 630) |
| `videos/` | The ChatGPT plugin's review walkthrough (`weight-class-review-walkthrough.mp4`, made by `store/chatgpt-plugin/demo/record.cjs`; its poster is `images/review-walkthrough-poster.jpg`) |

## How it is served

`server/index.mjs` serves this folder next to the API routes (`/api/*`):

- `/` → `index.html`, `/privacy` → `privacy.html`, `/terms` → `terms.html`, `/delete-account` →
  `delete-account.html`, `/health-data` → `health-data.html`, `/support` → `support.html`
- `/style.css`, `/home.css` and `/images/<file>` as they are (files directly inside `images/`, no subfolders)
- `/videos/<file>.mp4` from `videos/`, with byte ranges (Safari needs them to play a video, and seeking uses them)
- old links such as `/privacy.html`, `/terms.html` and `/index.html` redirect (301) to the clean URLs, so the
  `privacy.html` / `terms.html` links between the pages keep working
- any other path gets `404.html` with status 404

HTML is sent with `Cache-Control: no-cache`, CSS and images are cached for a day. The server only knows the routes
above: if you add a page, add it to `PAGES` in `server/index.mjs` as well.

The blog (`/blog`), the restaurant pages (`/restaurants`), `/ai-assistants`, `sitemap.xml`, `robots.txt`, `llms.txt`
and the Atom feed aren't files here: `server/site.mjs` renders them from `content/` and `data/chains.json` when the
server starts, with this folder's `style.css` and `site.css` (`BLOG.md`). Their canonical URLs come from `SITE_URL`.
Their footer links to the legal pages, so keep those URLs.

## Preview

- Quick look: open `legal/index.html` in a browser. The links between the pages work from the file system.
  `404.html` only renders correctly when it is served (see below).
- Like production, with clean URLs (`/privacy`, `/terms`), the redirects and the 404 page: run the production server
  from the repo root.

  ```bash
  npm run build:server   # exports the API routes into dist/ (once, and again after API changes)
  npm run start:server   # http://localhost:3000 (set PORT to use another port)
  ```

  `start:server` applies the database migrations before it starts listening, so it needs a `DATABASE_URL`. It does not
  read `.env`: pass the variable inline (`DATABASE_URL=... npm run start:server`) and point it at a development
  database, not production. Without it, the server logs a warning, skips the migrations and still serves these pages,
  but the API routes will not work. The files are read from disk on every request, so edits show up after a reload
  (a hard reload for CSS and images).

## Deploy

There is no separate deploy: the site ships with every Railway deploy of the server. Railway runs
`npm run build:server` and `npm run start:server` (see `railway.json`), and the server serves this folder, so a change
to `legal/` goes live with the next deploy of the branch Railway builds from.

The app opens `${EXPO_PUBLIC_LEGAL_URL}/privacy` and `${EXPO_PUBLIC_LEGAL_URL}/terms` (see `src/lib/links.ts`). Set
`EXPO_PUBLIC_LEGAL_URL` to the Railway server URL (the same value as `EXPO_PUBLIC_API_URL`, no trailing slash) in `.env`
and in your EAS environment variables. `EXPO_PUBLIC_*` values are baked in at build time, so rebuild the app after
changing it, for example when you add a custom domain to the Railway service.

## Before submitting to the App Store

Every placeholder is written in square brackets and highlighted in yellow on the page
(`<mark class="placeholder">[…]</mark>`). Replace each whole `<mark class="placeholder">[…]</mark>` element with the
real value, and also the `[Contact Email]` inside every `href="mailto:[Contact Email]"`.

- [x] `[Company Legal Name]`: UGC Mediakits (make sure it matches the registered name, e.g. with "LLC", and the seller on your Apple developer account)
- [x] `[Registered Address]`: 1025 Veterans Memorial Highway SE, Mableton, GA 30126, USA
- [x] `[Contact Email]` (support@ugcmediakits.com): an inbox you monitor for privacy, deletion, lost-password and support requests (Weight Class sends no
      emails of its own yet, so this inbox is the only way users can reach you)
- [x] `[Governing Law Jurisdiction]`: the State of Georgia, United States (where the company is)
- [x] `[Effective Date]` (September 28, 2026): the date the documents take effect (Privacy Policy, Terms, Consumer Health Data Privacy
      Policy)
- [x] `[EU Representative, if applicable]`: removed, none is appointed. Until you appoint EU and UK representatives, leave the EU/EEA and UK out of the App Store and Play availability (`store/README.md`). Was: name and address of your Article 27 GDPR representative if you have
      no establishment in the EU but offer the app there; otherwise delete that line from `privacy.html`
- [ ] Nothing is left: `grep -rn 'class="placeholder"\|\[[A-Z]' legal/*.html` prints nothing
- [ ] Optional: refresh the phone mockups (`images/phone-*.png`) and `images/og.png` if the screens change. They
      are real app screens in a phone frame: transparent PNG, 600 × 1258 px, no shadow (the same demo data as the
      App Store screenshots in `store/screenshots/`). Keep the `width`/`height` attributes in `index.html` in sync
- [ ] With a custom domain: update the `og:image` URL in `index.html` (social previews need an absolute URL) and set
      `SITE_URL` on Railway (the blog's and restaurant pages' canonical URLs, the sitemap, the MCP tools' links)
- [ ] When the app is live, add Apple's App Store badge to the download section of `index.html` (there's a comment)
- [ ] Re-read both documents against the app you ship: features, service providers (Railway, OpenRouter and OpenAI,
      Sentry) and the statements that depend on your settings:
  - OpenRouter privacy settings: training by providers and logging of your requests are turned off (the Privacy
    Policy says so). If the server calls OpenAI directly instead (`OPENAI_API_KEY`), update the AI sections and the
    provider list
  - Railway: the service, Postgres and the bucket stay in the US West regions; your plan's log retention matches
    "typically between 7 and 30 days"; if you turn on Postgres backups or point-in-time recovery, keep their retention
    within the 30 days the policy promises (Railway keeps monthly backups for 3 months)
  - Sentry, if `EXPO_PUBLIC_SENTRY_DSN` is set: data retention (about 90 days) and masked replays in production
  - When you add an email service (password reset, email verification) or another sign-in method, add it to both
    documents first
- [ ] Accept each provider's data processing agreement (Railway, OpenRouter, Sentry), and have the documents reviewed
      by a lawyer
- [ ] Deploy, check `/privacy`, `/terms`, `/delete-account`, `/health-data`, `/privacy.html` (redirect) and a random
      URL (404 page) on a phone, set `EXPO_PUBLIC_LEGAL_URL`, and add the Privacy Policy URL to App Store Connect and
      Google Play Console. Your App Privacy answers must match the policy: `store/README.md` has them, written
      against this policy (update both together)
- [ ] Google Play Console → App content → Data safety: the account deletion URL is `<server>/delete-account`
- [ ] If the landing page moves to its own domain, keep the separate "Consumer Health Data Privacy Policy" link on
      its homepage (Washington requires a distinct homepage link) and keep `/delete-account` on the API's domain (its
      form posts to `/api/account/delete`)
