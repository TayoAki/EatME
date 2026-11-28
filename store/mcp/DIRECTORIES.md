# Where to list Weight Class (directories, registries, launch sites)

> Researched 27 November 2026 from each site's own submit, rules or about page (`research/ai-assistants-and-search.md`
> has the wider research). Every listing uses the server's Railway address, `https://api-production-174d.up.railway.app`
> (decided 27 November 2026). Paste from `submission-manifest.json`; log every submission in `submissions-log.json`.
> Reach figures are each site's own claim. "Unconfirmed" means the site blocked our check and the detail comes from
> its submit page as a search engine indexed it.

## Order of work

1. ~~**Official MCP Registry**~~: **published 27 Nov 2026** as `io.github.TayoAki/weight-class` 1.0.0 by
   `.github/workflows/mcp-registry.yml` (GitHub OIDC; bump `version` in `server.json` to publish a change). Glama
   picks it up within the hour; to claim it, send Claude the JSON Glama shows (it sets `GLAMA_CLAIM`), then send the
   pull request to punkpeye's remote list (it needs the Glama listing; text below in [Ready to paste](#ready-to-paste)).
   The owner's step-by-step for every listing, with the files and paste-ready texts: `node store/owner-kit/build.mjs`.
2. **Claude's directory** (from any paid Claude plan).
3. **ChatGPT's plugin directory**: the package is built (`store/chatgpt-plugin/weight-class-1.0.0.zip`, with the
   five and three test cases checked on the server, and the review video at `/videos/weight-class-review-walkthrough.mp4`);
   `store/chatgpt-plugin/README.md` has the portal steps. Left for you: the identity check and the challenge token
   (send it to Claude).
4. **Free developer lists:** ~~mcpservers.org~~ **submitted 27 Nov 2026** (free form, submission 22271, reviewed
   within 2 weeks; the approval email goes to the support inbox). TensorBlock (issue form) is [ready to
   paste](#ready-to-paste). Perplexity: the proposal email is drafted in `perplexity-connector-email.md`. Cline's marketplace hasn't changed since June 2025 and wants a repo whose README sets the
   server up: skip it. Goose: later.
5. **People, not developers:** AlternativeTo and SaaSHub; Product Hunt on a planned day; Future Tools and The Rundown;
   a Show HN post for the MCP server in your own words.
6. **Apple:** a featuring nomination with the next version.
7. **Paid**, if you decide to: There's An AI For That ($49) first.

Log each one in `submissions-log.json` as it goes.

## Rules for every submission

- **Free first.** Nothing paid without the owner's yes; the paid options are collected in [Paid, for a
  decision](#paid-for-a-decision).
- **The owner's own words where a site asks for them.** Hacker News says "Don't post generated text or AI-edited
  text", and Product Hunt's comment rule is "No LLMs or Chrome extensions please!". Posts and comments there are
  written by a person; the manifest's facts are for forms.
- **Competitor names only in "alternative to" fields** (AlternativeTo, SaaSHub), never in App Store metadata (Apple
  2.3.7).
- **Contact:** the brand and support@ugcmediakits.com only: no personal name, phone or street address (directories get
  scraped and resold).
- **No vote asking**: Product Hunt, Hacker News and AlternativeTo all ban it.
- **Same facts everywhere:** the manifest's copy; no "best", "#1", "healthy", "accurate" or "verified".

## 1. MCP registries and AI-assistant stores

Publish to the official registry first: other directories copy it. Then the assistants' own stores, where everyday
users find connectors, then the free developer lists.

### The official registry (others copy it)

| Registry | Status | What it takes | Where |
| --- | --- | --- | --- |
| **Official MCP Registry** | Preview (v1.8.19 released 27 Nov 2026) | `store/mcp/server.json` (remote only, no package needed, 2025-12-11 schema). From `store/mcp/`: `mcp-publisher login github` as TayoAki (a personal account, so `io.github.TayoAki/*` works), then `mcp-publisher publish` | modelcontextprotocol.io/registry/remote-servers |

Copies it: **Glama** (every hour, unreviewed), **mcp.directory**, **PulseMCP** (once it reopens; submissions paused
since 3 Sep 2026) and the **GitHub MCP Registry** (github.com/mcp, curated, 922 servers: after the registry, email
partnerships@github.com; whether that route is still current is unconfirmed).

### Where everyday assistant users find it

| Store | Status | What it takes | Submit |
| --- | --- | --- | --- |
| **Claude Connectors Directory** | Live. Reaches every Claude plan, Free included, on web, desktop and mobile; ranked by use; can be suggested in chat | Any paid Claude plan to submit. Every tool needs a `title` and `readOnlyHint` (done); no sign-in is fine for public data; docs (`/ai-assistants`), privacy (`/privacy#ai-assistants`), support, icon; an automatic scan, then a "Community" label; no fixed review time; no domain proof. Its policy treats healthcare as high-risk: describe the server as published nutrition facts, not medical advice, and answer "personal health data": no | Developer portal → MCP connector (claude.com/docs/connectors/building/submission) |
| **ChatGPT and Codex plugin directory** (it replaced the App Directory on 9 Jul 2026) | Live; one review at a time; rescanned daily | A verified individual or business matching the listing (UGC Mediakits); the token at `/.well-known/openai-apps-challenge` (`OPENAI_APPS_CHALLENGE` on Railway); the privacy policy; 5 positive and 3 negative test cases (in the package, `store/chatgpt-plugin/weight-class/plugin.json`); a video walkthrough; suitable for ages 13-17; content we "own or have permission to use" (the chains' numbers are facts from their own pages, USDA's are public domain) | platform.openai.com/plugins |
| **Perplexity plugins** | Live; curated, "does not guarantee" a listing | Companies only, by proposal form (a Google sign-in) or email to connectors@perplexity.ai (drafted: `perplexity-connector-email.md`) | pplx.ai/connector-form-submission |
| **Google Connected Apps** (Gemini app, Search) | Preview since 28 Oct 2026, for US developers | Apply, then the Connected Console. Its docs cover OAuth 2.1; whether a server without sign-in is accepted is unconfirmed | developers.google.com/connected-apps |
| **Meta Muse connectors** | Live (terms from 18 Sep 2026) | Business verification and a three-stage review. Its terms ban medical or health advice without authorization: our tools give nutrition facts, no advice | platform.muse.ai → Submit a connector |
| **Meta AI connectors** (Meta AI app, glasses) | Developer preview | An application form, accepted in waves | dev.meta.ai/products/connectors |
| Mistral Vibe (was Le Chat), xAI Grok | Curated directories, no public route found | People add the server by its URL on any Mistral plan and on Grok (`/ai-assistants` has the steps) | |

**Health areas.** ChatGPT Health has no published way to apply, but it reads Apple Health, and "nutrition apps can
also reach Health indirectly" that way: the calories and macros Weight Class writes to Apple Health already reach it
for people who connect both. Perplexity Health and Copilot Health have no partner route.

### Developer directories and lists (free)

| Directory | Status | What it takes | Where |
| --- | --- | --- | --- |
| **Glama** | 131,890 servers and 54,859 connectors (27 Nov 2026) | Arrives from the registry within the hour; or Add Server → "Hosted endpoint" (reviewed by hand). Claim it with `/.well-known/glama.json`: set `GLAMA_CLAIM` on Railway to the JSON its claim page shows (a DNS record isn't possible on railway.app) | glama.ai/mcp/faq |
| **punkpeye/awesome-remote-mcp-servers** | Active (26 Nov 2026) | A pull request to its Food & Dining or Health & Fitness section, with the 🔓 mark (no sign-in). The server must be a Glama connector first (CI checks the badge), the PR author must star the repo, and the endpoint must answer `initialize` (it does). Line: `awesome_list_bullet` in the manifest, in the list's own format | github.com/punkpeye/awesome-remote-mcp-servers |
| **TensorBlock/awesome-mcp-servers** | Active (27 Nov 2026), 7,747 links, a free index API | Issue form or PR: endpoint, auth (none), license | github.com/TensorBlock/awesome-mcp-servers |
| **mcpservers.org** | Live | A form with a remote checkbox and the registry name; free (reviewed within 2 weeks) or $39 (24 hours) | mcpservers.org/submit |
| **Cline MCP Marketplace** | 3,796 open issues; judged on "community adoption" | An issue with the repo URL (a subfolder is fine) and a 400 × 400 PNG icon | github.com/cline/mcp-marketplace |
| **Docker MCP Catalog** | Active, 3,714 open PRs | A PR with `server.yaml`, `type: remote`, no OAuth needed; Docker's review; "license must allow use" (see the license decision below) | github.com/docker/mcp-registry |
| **LobeHub** | 130,956 servers | Publishing is behind sign-in (an agent prompt or its CLI) | lobehub.com/mcp |
| **Goose extensions** | 57 entries, last added 29 Jul 2026 | A PR to its servers list (inferred) | github.com/aaif-goose/goose |
| **mcp.directory** | 2,303 servers | Its form wants a GitHub repo URL; it also copies the registry, so skip the form | mcp.directory/submit |

Paid: **mcp.so** ($39, a "Remote Server" type), **MCP Market** ($29: "Remote MCP endpoints need a separate paid
listing"), mcpservers.org's 24-hour review ($39).

### Not for us, or not yet

- **punkpeye/awesome-mcp-servers** (the main list): only servers "you install and run yourself"; remote ones go to its
  remote list above.
- **Cursor Marketplace** ("All plugins must be open source") and **cursor.directory**: developer plugins in a repo.
- **Smithery**: now "a curated set of verified servers" with no submissions (its proxy and accounts closed on 31 Oct
  2026). **ClawHub**: only its admins publish remote servers.
- **AWS Marketplace** (API key or OAuth only) and **Microsoft 365 Copilot** (enterprise tenants, OAuth).
- **Gemini CLI gallery**: crawls repos tagged `gemini-cli-extension` with a `gemini-extension.json` at the root, so it
  needs a repo of its own.
- **wong2/awesome-mcp-servers** (takes no PRs), **modelcontextprotocol/servers** (points to the registry),
  **jaw9c/awesome-remote-mcp-servers** (OAuth servers).
- **Server cards** (SEP-2127, final on the optional extensions track since 6 Oct 2026: a card at
  `<endpoint>/server-card` and `/.well-known/ai-catalog.json`): nothing reads them yet. Add one when a registry or
  client does.

**Already listed and similar:** Fast Food Index (in punkpeye's remote list) and Snowbelly Nutrition
(`app.snowbelly/nutrition`, USDA data, in the official registry). Weight Class's difference: 100 chains, each item
with its own source page and checked date.

**The license decision.** The EatME repo is public but has no license, so it is "all rights reserved". The remote
routes above don't need one; Cursor, Docker, Glama's repo listings and punkpeye's main list want open source.
Recommendation: skip those for now rather than license the app's code.

## 2. "Alternatives" and software sites

These answer "MyFitnessPal alternatives" and "Cal AI alternatives", queries ChatGPT and Perplexity cite.

| Site | Cost | What it takes | Submit |
| --- | --- | --- | --- |
| **AlternativeTo** | Free (optional paid priority review, 1-2 business days) | An account with a verified email; anyone, makers included, can add an app, then claim developer access with an email at the app's domain. Turns down "a thin wrapper around someone else's model", single-country apps and unreleased apps; no links in descriptions; vote manipulation banned (Terms, 7 Oct 2026). Lead with GLP-1 logging and What to order so it doesn't read as a wrapper. Normal queue: "several thousand apps" | User menu → Suggest new application (alternativeto.net/faq) |
| **SaaSHub** | Free (paid Featured, price unconfirmed) | Takes "mobile apps (with decent websites)"; list competitors or the app goes to the bottom of the queue; verifying the listing (an email at the domain or an HTML snippet) moves it up. Already has calorie-counter categories with AI photo apps | saashub.com/services/submit (unconfirmed) |

The domain email both ask for can't be at railway.app: use the HTML-snippet route where there is one, or skip the
claim step.

## 3. Launch sites

| Site | Cost | What it takes | For |
| --- | --- | --- | --- |
| **Product Hunt** | Free | A personal account at least a week old (or a newsletter subscriber). Featuring is editorial and skips "minimal, undifferentiated products focused mainly on immediate monetization" (10 Mar 2026). Its "alternatives" pages showed up for Cal AI | The app, on a planned launch day |
| **Show HN** (Hacker News) | Free | "Something you've made that other people can play with", "ideally without barriers such as signups"; no upvote asking; human-written post | **The MCP server**, not the app (the app needs an account, has a paywall and is iPhone only) |
| **PeerPush** | Free queue ("can be long"); $45 instant | Claims 1,533,157 monthly visits and an iOS filter; its "Cal AI alternatives" page lists small calorie apps | The app |
| **Uneed** | Free; $19.99 fast-track | Launch date at least 50 days out; an upvote score of 10 on the day to stay listed (20 for a followed link). Lists iPhone calorie apps already. Claims 200K monthly visitors | The app |
| **Fazier** | Free with a backlink to Fazier on the homepage or footer; paid $29-$99 | Listed within 30 days | The app (only if we add the badge) |
| **Peerlist Launchpad** | Free | A verified profile and a complete project page; launches on Mondays | The app |
| **Indie App Catalog** | Free | On the US App Store; indie makers only | The app |
| **DevHunt** | Free (a week of your choice is $49) | Developer tools only ("Not for developers, so not in the vote") | The MCP server only |

## 4. AI tool directories

| Site | Cost | Notes | Submit |
| --- | --- | --- | --- |
| **Future Tools** (Matt Wolfe) | Free | Manual review, no timeline; already lists photo-calorie apps | futuretools.io/submit-a-tool |
| **The Rundown Supertools** | Free | By email to support@therundown.ai | therundown.ai/submit |
| **ShowMeBest.AI** | Free (or $9.99 / $49.99) | 24-hour review | showmebest.ai/submit |
| **Good AI Tools** | No fee stated | Sign-in, editorial review | goodaitools.com/get-started |
| **There's An AI For That** | $49 ($437 with the newsletter); free only if picked from its monthly thread on X | The biggest audience claimed (4.5M+ visits a month, 1.8M+ newsletter), already lists Cal AI and iOS photo-calorie apps; takes "AI tools, MCPs, GPTs", so the MCP server can be a second listing; refunds if not published | theresanaiforthat.com/launch/ |
| **TopAI.tools** | $47 (24-48 h) | Its "X alternatives" pages showed up for calorie apps; refunds if rejected | topai.tools/submit (unconfirmed) |
| **Toolify** | $99 (unconfirmed) | Listed in 48 h | toolify.ai/submit |
| **Easy With AI** | $125 (unconfirmed); free only for educational, research, science or medical tools | Not for us | easywithai.com/submit-tool/ |

## 5. Apple

**App Store featuring nomination** (App Store Connect → Featuring Nominations; developer.apple.com/app-store/getting-featured/):
free, at least two weeks before a release and up to three months ahead. Apple weighs user experience, innovation,
accessibility and localization. It's the one "health app directory" with real consumer reach that takes makers'
submissions. Nominate each version with a story (What to order, Flamie, GLP-1 mode).

## Paid, for a decision

| Option | Price | Why it might pay |
| --- | --- | --- |
| There's An AI For That | $49 | The largest AI-tool audience, lists competitors already, MCP servers accepted |
| TopAI.tools | $47 | Its "alternatives" pages rank for calorie apps |
| PeerPush instant | $45 | Skips a long free queue |
| BetaList | Shown at the end of the form (paid only) | 500,000+ pageviews a month, 70,000+ newsletter; takes launched-but-little-known products; link the site, not the App Store |
| Toolify | $99 (unconfirmed) | Fast listing |
| Uneed fast-track | $19.99 | Skips the 50-day wait |

Recommendation: start with everything free; if one paid listing, There's An AI For That ($49).

## Not worth it

- **Futurepedia**: no way to submit (its submit pages return 404).
- **Slant**: winding down (AlternativeTo, 29 Sep 2026).
- **aidirectori.es**, Uneed's $249 auto-submit, PeerPush's "Submit to 100 directories": mass submission services, weak
  links and the same copy everywhere.
- **AI Agents Directory**: workflow agents, the wrong audience.
- **Indie App Santa**: $150+ a featured day and built for free lifetime deals, which every AI scan would cost us.
- **ORCHA**: an £850 compliance review for NHS buyers, no consumer reach. **Healthify NZ** and **BridgingApps**: the
  wrong audience. No other health or nutrition directory with consumer reach takes makers' submissions.
- **148Apps** (now games news), **AppAdvice** (didn't resolve), **Indie Hackers** (founders, not users).
- **Awesome Tools** (awesome.tools): its free listing needs a custom domain, domain rating 20, 30 referring domains,
  200 monthly visits and a backlink; otherwise $49. Later, maybe.
- Paid backlink services (LinkDR and the like): against Google's link spam policies.

## Ready to paste

GitHub lists have to be sent from your own GitHub account (this session can't post to other people's repos).

### punkpeye/awesome-remote-mcp-servers (after Glama lists the server)

1. Check that `https://glama.ai/mcp/connectors/io.github.TayoAki/weight-class` opens (Glama imports the registry
   every hour), and claim it there (`GLAMA_CLAIM`).
2. Star github.com/punkpeye/awesome-remote-mcp-servers (required), fork it, and in `README.md` under
   **🍽️ Food & Dining**, add this between "Ullas Opskrifter" and "WRDO" (alphabetical):

```markdown
- [Weight Class](https://api-production-174d.up.railway.app/ai-assistants) `https://api-production-174d.up.railway.app/api/mcp`
  [![Weight Class MCP connector](https://glama.ai/mcp/connectors/io.github.TayoAki/weight-class/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.TayoAki/weight-class)
  🔓 - Calories and macros for 15,171 items at 100 US chains from their own published numbers, plus USDA foods.
```

3. Pull request title: `Add Weight Class (restaurant nutrition)`. Description, in your own words: what it does,
   that it needs no sign-in, and that `/ai-assistants` links the Glama listing.

### TensorBlock/awesome-mcp-servers (issue form "Add MCP server")

| Field | Paste |
| --- | --- |
| Server name | `io.github.TayoAki/weight-class` |
| Project URL | `https://api-production-174d.up.railway.app/ai-assistants` |
| Best category | Other / not sure (food and nutrition data) |
| What can an agent do with this server? | Look up calories, protein, carbs, fat, fiber, sugars and sodium for 15,171 menu items at 100 US restaurant chains, each from the chain's own published nutrition information with its source page and checked date; filter by calories and protein and sort by protein per calorie; and look up USDA FoodData Central foods per 100 g and per portion. |
| Install or connection instructions | `Remote endpoint: https://api-production-174d.up.railway.app/api/mcp (Streamable HTTP, no auth). Claude Code: claude mcp add --transport http weight-class https://api-production-174d.up.railway.app/api/mcp` |
| Transport | streamable-http |
| Auth requirements | no auth |
| Known supported clients | Claude, ChatGPT (custom MCP server), Le Chat, Claude Code, Cursor, VS Code, any Streamable HTTP client |
| License | Proprietary hosted service (no license) |

### mcpservers.org (submitted 27 November 2026)

Sent as submission 22271 on the free plan: name `Weight Class`; category Other (it has no health or food
category); description `copy.mcp_description_100c`; URL `https://api-production-174d.up.railway.app/ai-assistants`;
registry name `io.github.TayoAki/weight-class`; remote URL `https://api-production-174d.up.railway.app/api/mcp` with No
authentication; contact support@ugcmediakits.com. The approval email goes to that inbox.
