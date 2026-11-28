# Weight Class in ChatGPT's plugin directory

The package for ChatGPT's plugin directory (Agent Plugins 1.0.0, read 27 November 2026 from OpenAI's "Upload and
submit your plugin", "Package your plugin", "Build skills" and the plugin guidelines). Listing in the directory is
what lets ChatGPT **Free, Go and Plus** users add Weight Class: those plans can't add a server by URL
(`AI-ASSISTANTS.md` §2a).

| File | What it is |
| --- | --- |
| `weight-class-1.0.0.zip` | The upload: the folder below with its files at the archive root |
| `weight-class/plugin.json` | Name, version, the listing (display name, descriptions, category, links, icons, starter prompts), the 5 + 3 review test cases, release notes, countries |
| `weight-class/mcp.json` | The server: `https://api-production-174d.up.railway.app/api/mcp`, Streamable HTTP, no authentication |
| `weight-class/skills/restaurant-nutrition/SKILL.md` | How to use the tools and answer with the source (a public package must contain one valid skill) |
| `weight-class/assets/` | `logo.png` (the app icon, 1024 px), `icon.png` and `icon-dark.png` (the glyph for the composer, 512 px) |
| `demo/walkthrough.html`, `demo/record.cjs` | The review video: a page that sends each test case's tool call to the live server, and the script that films it |

Checked before committing: every length limit, the name pattern, the four listing URLs (all 200 on the live site),
the ZIP layout (no `__MACOSX`, dotfiles or symlinks), and each positive test case run against the server.

## What the owner does

### 1. Before uploading

1. **A Platform account** at platform.openai.com with a project on **global** data residency (EU-residency projects
   can't submit MCP plugins). The person submitting must be the organization owner or have Apps Management Write.
2. **Verify an identity** in organization settings (General). The directory shows the name of the identity you pick
   at upload: individual verification shows **your own name** publicly, business verification shows the business
   name. Decide which before you start.
3. **The demo video is made** and in the package (`review.demo_recording_url`):
   https://api-production-174d.up.railway.app/videos/weight-class-review-walkthrough.mp4 (2 min 12 s, 1080p, no
   sound; also on `/ai-assistants`). It opens the live server, lists the six tools and their hints, sends each positive
   case's tool call and shows the real answer next to the expected result, and shows why the three negative cases
   have no tool to call. It says on screen that it wasn't recorded inside ChatGPT: OpenAI asks for a walkthrough that
   demonstrates "the test cases and plugin functionality" and doesn't say where it must be filmed, but a reviewer may
   still ask for one in ChatGPT. If they do, or if you'd rather send your own: add the server to ChatGPT as a custom
   plugin (the Pro, Business or Enterprise steps on `/ai-assistants`), record the five prompts and one negative,
   upload it where anyone with the link can watch, put that URL in `demo_recording_url`, bump `version` and rebuild.

### 2. Upload and connect

1. platform.openai.com/plugins → **Upload** → **With MCP** → choose `weight-class-1.0.0.zip`.
2. Check **MCP Server URL** (`https://api-production-174d.up.railway.app/api/mcp`) and **Authentication: No
   authentication**.
3. **Domain verification:** the portal shows a token. Send it to Claude, which sets `OPENAI_APPS_CHALLENGE` on the
   `api` service (not from Railway's dashboard: its Deploy would also apply the secret changes staged on 22 October);
   the server then answers
   `https://api-production-174d.up.railway.app/.well-known/openai-apps-challenge` with exactly that token as plain
   text. Choose **Connect** once it's live, then let the tool scan run.
4. **Tool hints:** all six tools declare `readOnlyHint: true`, `destructiveHint: false`, `openWorldHint: false`. If the
   portal asks why:
   - read-only: "Every tool only reads a stored data set of published nutrition numbers; none writes, sends or
     changes anything."
   - not destructive: "Nothing can be deleted, overwritten or sent."
   - not open-world: "The tools search a fixed catalog (100 chains' menus and USDA foods), not the web or arbitrary
     destinations."
5. The skill scan can take up to 2 hours.

### 3. Review details, then submit

1. **Metadata & Skills → Review information → Review details:** the five positive and three negative test cases, the
   video URL and the release notes come in from the ZIP (read-only there). Check them and choose **Save details**.
   There are no reviewer credentials: the server has no sign-in.
2. Answer the policy attestations, then **Submit for review**. Once it's approved, you choose when to publish.
3. After publishing, changes to the server go live on their own once they pass OpenAI's checks; changes to
   `plugin.json`, the skill or the icons need a new ZIP with a new `version`.

## Choices made in the package (change them in `plugin.json` first)

- **Category: Education & Research.** There's no food or health-and-fitness category; Healthcare reads as medical
  care, and a lookup of published facts is closest to a reference tool. Switch if the reviewer asks.
- **Countries: US only.** The data is US menus; the same chains' menus differ abroad. `"countries": []` would list it
  everywhere.
- **No onboarding skill.** Nothing needs setting up after install.
- **Listing text** follows the plugin guidelines: what it does, who it's for and its limits; no prices, trials,
  Premium, comparisons or promotion of the app, and nothing aimed at weight loss (plugins must suit users 13 to 17).
- **Test case 5** uses Taco Bell because Weight Class doesn't have its menu. When Taco Bell is added, swap in a chain
  that isn't in the data.
- **The server address can't change** after publishing without a new plugin. It stays on the Railway address
  (decided 27 November 2026); move to a custom domain before submitting if that's ever planned.
- **`mcp.json` auth block:** OpenAI's build guide declares no authentication as
  `extensions["com.openai"].auth.type: "none"` on the server entry, but the published Agent Plugins schema doesn't list
  `extensions` there yet. OpenAI's upload checks only the file's basic shape. If an upload rejects it anyway, delete
  the `extensions` block, rebuild, and set "No authentication" in the portal.

## What a reviewer may ask

- **Guideline 3.5(a), authorized access** ("Do not scrape external websites … without proper authorization"): the
  server never fetches another site when it answers. It serves a stored data set of the nutrition facts each chain
  publishes for its customers, which US chains with 20 or more locations must make available (21 CFR 101.11);
  `data/chains/README.md` says how each menu was copied and checked, and every item links to the chain's own page.
  USDA FoodData Central is public domain.
- **Data practices:** the server keeps no questions. Its log has the tool, the number of results and the name the
  client gives itself; the IP address is held briefly in memory for the rate limit. All of it is disclosed at
  `/privacy#ai-assistants`.
- **Health:** the tools return nutrition facts only; there are no medicine, dosing or diet tools, and the listing and
  the skill say the numbers aren't medical advice.

## Rebuild after a change

```bash
cd store/chatgpt-plugin/weight-class
# bump "version" in plugin.json first; every upload needs a new one
zip -r -X ../weight-class-<version>.zip plugin.json mcp.json skills assets
```

Re-run the five positive prompts against the live server before uploading (the expected results quote real numbers).

## Re-record the video

After a change to the server's answers or to the test cases (the page reads them from `weight-class/plugin.json`):

```bash
node store/chatgpt-plugin/demo/record.cjs   # writes legal/videos/weight-class-review-walkthrough.mp4, then push
```

It needs Playwright's Chromium and ffmpeg, calls the live server for every case and writes nothing if a call fails.
`--server <url>` films another server (for example a local one); open `demo/walkthrough.html?speed=8` through a local
web server to check a layout quickly.
