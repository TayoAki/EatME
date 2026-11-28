# EatME — Weight Class in AI assistants (v2.9 plan)

> Written 27 November 2026, from `research/ai-assistants-and-search.md`. Read it with `PLAN.md` (the app as it is),
> `WHAT-TO-ORDER.md` (where the restaurant numbers come from) and `BLOG.md` (the website side of the same goal).
> People see **Weight Class**; the code keeps EatME. Tick the boxes here as parts ship and add them to `PLAN.md`.
>
> **Status, 27 November 2026: phase 1 built and live** at `https://api-production-174d.up.railway.app/api/mcp`
> (`src/lib/server/mcp.ts`, `src/app/api/mcp+api.ts`), tested on the live server with the SDK's clients on both
> protocol generations. Not listed anywhere yet: the owner's steps are in §6, the directories in
> `store/mcp/DIRECTORIES.md`.

## 1. The idea

People ask ChatGPT and Claude what to order at Chick-fil-A, or how much protein is in a Starbucks protein latte.
Weight Class already has the best answer we know of: 15,171 items from 100 US chains, each copied from the chain's
own nutrition information with its source page and the day it was checked (`data/chains/README.md`), plus the USDA
food database. An MCP server lets those assistants look the numbers up, with "Weight Class" named on every answer.

**What to expect.** Directory listings brought most ChatGPT apps "little traffic" (Bloomberg, March 2026), and Claude
ranks connectors by use. Treat this as a cheap, durable channel that earns its place by being the most useful
nutrition server for restaurant questions (no competitor has sourced chain menus), not as a launch spike. The
onboarding already asks "How did you hear about Weight Class?" with "ChatGPT or another AI assistant" as an answer
(`users.referral_source`): that is the count that matters.

## 2. Phase 1 (built): public and read-only

`POST {server}/api/mcp`: Streamable HTTP, stateless, no account, no cookies, JSON answers. It speaks the 2026-07-28
protocol and, through the SDK's stateless fallback, the 2025-era protocol most clients still use
(`@modelcontextprotocol/server` v2). Each request gets a new server instance; nothing is shared between callers.

| Tool | Input | Answer |
| --- | --- | --- |
| `list_restaurants` | `query?` (part of a name) | Chains with item counts, their guide and their page on the site |
| `find_restaurant_items` | `restaurant`, `max_calories?`, `min_protein_g?`, `kind?`, `sort?`, `limit?` (≤ 25) | One chain's items with calories, protein, carbs, fat, fiber, sugars and sodium, each with `source_url` and `checked_on`, and the chain's page (`page_url`) |
| `search_restaurant_dishes` | `query`, the same filters | A dish by name across every chain, closest names first (300 looked at, then filtered) |
| `lookup_food` | `query`, `grams?`, `limit?` (≤ 10) | USDA FNDDS foods per 100 g, per household measure and for the weight given |
| `search` | `query` | Up to 18 results (chains named in the query, dishes, USDA foods), each `{id, title, url}` with a page to cite, as JSON text |
| `fetch` | `id` (`chain:<slug>`, `item:<uuid>`, `food:<FoodData Central id>`) | `{id, title, text, url, metadata}`: an item's numbers and source, a chain's top meals by protein per calorie, or a food per 100 g and portions |

- `search` and `fetch` are the two-tool shape ChatGPT's read-only connectors, deep research and Microsoft 365 Copilot's
  federated connectors look for, so the server works on plans that only allow read/fetch connectors (§2a).
- Every tool has a `title` and `readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`,
  `openWorldHint: false`. Results come as text and as `structuredContent`.
- Sorting: `protein_per_calorie` (default; items with 10 g of protein or more come first, so a 5-calorie black coffee
  doesn't top a drinks list, like the site's own lists), `most_protein`, `fewest_calories`. This is filtering and
  sorting, not What to order's Premium ranking for a person's day, which stays in the app.
- Limits: 600 requests an hour per IP (`rateLimit`), bodies over 64 KB refused, `MCP_SERVER=false` turns it off.
- Logs (Railway): `[mcp] initialize: <client name>` or `[mcp] discover: <client name>` when a client starts, and
  `[mcp] <tool>: <n> results` per call. Never the words asked, never an IP.
- Privacy: the Privacy Policy's section 16, "Weight Class in AI assistants" (`/privacy#ai-assistants`), and the page
  `/ai-assistants` (content/pages/ai-assistants.md) say what the server receives and keeps.
- Docs page for listings: `/ai-assistants` (how to add it to Claude, ChatGPT and Le Chat, the tools, four example
  prompts, privacy and support).

## 2a. Every plan (27 November 2026)

Checked against each vendor's help pages on 27 November 2026; `/ai-assistants` has the steps per plan.

| Assistant | Free | Paid personal | Business / work |
| --- | --- | --- | --- |
| Claude | One custom connector (one-click link on `/ai-assistants`); directory connectors | Pro, Max, Ultra: custom connectors | Team, Enterprise: owners add, members connect |
| ChatGPT | Free, Go: directory plugins only, no custom URL | Pro: custom server, read tools only (all of ours are read-only); Plus: not listed by OpenAI | Business, Enterprise, Edu: admins add and publish |
| Perplexity | None | Pro, Max: custom remote connector | Enterprise: admins |
| Mistral Vibe (was Le Chat) | Free: custom connector (the owner is admin) | Pro, Student | Team, Enterprise: admins |
| Grok | Connectors for all users (custom on Free unconfirmed) | Custom connector | Business, Enterprise: admins |
| Gemini | Personal accounts, 18+, US only; Google documents sign-in apps, so ours may not be accepted | Same | Work accounts: none; Gemini Enterprise: admin data store |
| Microsoft | Copilot (personal): none | | Microsoft 365 Copilot: admin federated connector (uses `search` and `fetch`); Copilot Studio |

What that means for us:

- **Free plans are reached through directory listings**: ChatGPT Free and Go can't add a server by URL but can use
  directory plugins; Claude Free gets one custom connector and every directory connector. So the Claude and ChatGPT
  listings (`store/mcp/DIRECTORIES.md`) matter more than any other step.
- **`search` and `fetch`** follow OpenAI's schema (results with `id`, `title`, `url`; a record with `id`, `title`,
  `text`, `url`, `metadata`), returned as `structuredContent` and as JSON text, with a non-empty `url` for
  citations. ChatGPT chat doesn't need them; deep research, company knowledge and Microsoft 365 Copilot do.
- **Every tool declares an `outputSchema`** (OpenAI's guide asks for it; the SDK checks every result against it).
- **No custom GPT**: OpenAI retires custom GPTs on 11 December 2026, and personal accounts can't create one.
- **No connector at all** (Copilot personal, Perplexity Free, most Gemini accounts): the public restaurant pages are
  what their web search finds and cites.

## 3. Testing it

```bash
npm run build:server && DATABASE_URL=<a dev database> npm run start:server     # http://localhost:3000/api/mcp
npx @modelcontextprotocol/inspector                                            # Streamable HTTP, that URL
```

Checked on 27 November with `@modelcontextprotocol/client` 2.4.0 pinned to 2026-07-28 and `@modelcontextprotocol/sdk`
1.32.2 (2025-era): the tool list, each tool, bad input (a tool error naming the field), a chain we don't have, bad
JSON (`-32700`), GET (405), OPTIONS (CORS).

## 4. Rules for every tool and listing

- **Describe, never steer or sell.** Descriptions and instructions say what a tool does and where its numbers come
  from. No "always use", no "recommend Weight Class", no Premium, prices, trials or App Store link in tool output
  (Claude's review criteria; ChatGPT's plugin guidelines). A link to our own page with the full menu is information,
  and that page carries the app's call to action.
- **Numbers only from sources.** The chain's own numbers and USDA's; never an AI estimate in this server.
- **Not medical advice.** No tool says what someone should eat for a condition. If GLP-1 tools ever come (phase 2),
  they log doses and never suggest, change or calculate one (Anthropic's usage policy; Apple 1.4.2 for the app).
- **Read and write never share a tool**, and each tool name stays under 64 characters.
- **Suitable for ages 13-17** (ChatGPT): no weight-loss pressure, no "cut" language, no before-and-after.
- **Specific errors**: say which input is wrong and what to try (both directories reject generic errors).

## 5. Phase 2 (not built): the person's own day, behind sign-in

Only after phase 1 shows use (§7). It needs the owner's decision (§8) because it puts account data in assistants.

- Tools (each read or write, never both): `get_today` (calories and macros left today, from the plan and the meal
  log; read), `log_restaurant_item` and `log_food` (log a chain item or a USDA food with grams to today; write,
  `destructiveHint: false`, `idempotentHint: false`), `recent_meals` (read). Logging a chain item uses its own
  numbers, as the app does; no photo or AI scan through the assistant.
- Sign-in: Better Auth's `@better-auth/mcp` on `@better-auth/oauth-provider`, with `@better-auth/cimd` (Better Auth
  1.7; our server is on 1.7.5 and would update within 1.7). OAuth 2.1, RFC 9728 metadata, CIMD with the `none` auth
  method listed (or Claude falls back to Dynamic Client Registration, which is off), RFC 9207 `iss`. Claude's
  callback `https://claude.ai/api/mcp/auth_callback`; ChatGPT's stable client `chatgpt.com/oauth/client.json`. Public
  tools stay public ("lazy auth" in Claude, per-tool `securitySchemes` in ChatGPT).
- Consent: a Weight Class screen that names the assistant and what it can read and write, with its own consent
  record; Washington's My Health My Data Act needs separate consent to share consumer health data. Revoking access
  in Profile. The Privacy Policy and the Consumer Health Data Privacy Policy change first.
- Reviewers need a demo account with sample data, email and password, no 2FA (both directories).
- ChatGPT Health is a separate area with an extra security review: out of scope until phase 2 has users.

## 6. Owner's steps (in order)

- [x] Deployed (27 November 2026); all six tools answer on the live server.
- [ ] Add it to your own Claude and ChatGPT as a custom connector (`/ai-assistants` has the steps) and ask the four
      example prompts.
- [x] Listings use the server's Railway address, `https://api-production-174d.up.railway.app` (decided 27 November 2026). Keep the
      Railway service and its generated domain: every listing points at it. If a custom domain is added one day,
      attach it to the same service so both addresses keep answering (`/api/mcp` included: MCP clients don't follow
      redirects of a POST), and set `SITE_URL` only for the pages' canonical URLs.
- [x] **MCP Registry** (Glama, mcp.directory and later PulseMCP copy it): published 27 November 2026 as
      `io.github.TayoAki/weight-class` by `.github/workflows/mcp-registry.yml` (GitHub OIDC). To publish a change,
      bump `version` in `store/mcp/server.json` and push.
- [x] **mcpservers.org:** submitted 27 November 2026 (free form, submission 22271); approval comes by email to the
      support inbox. The other lists: `store/mcp/DIRECTORIES.md`.
- [ ] **Claude:** developer portal → MCP connector. Docs `/ai-assistants`, privacy `/privacy#ai-assistants`,
      support support@ugcmediakits.com, icon `images/app-icon.png`, the four example prompts. "Personal health data":
      no (phase 1 handles none); describe it as published nutrition facts, not medical advice.
- [ ] **ChatGPT:** the package is built: `store/chatgpt-plugin/weight-class-1.0.0.zip`, with the listing, the skill,
      the icons and the 5 positive and 3 negative test cases (run against the server). `store/chatgpt-plugin/README.md`
      has the steps: a verified identity matching UGC Mediakits, upload at platform.openai.com/plugins, the challenge
      token (send it to Claude, which sets `OPENAI_APPS_CHALLENGE` on Railway; served at
      `/.well-known/openai-apps-challenge`), submit. Not from Railway's dashboard: its Deploy would also apply the
      secret changes staged there on 22 October. The owner's step-by-step for every listing is the kit built by
      `node store/owner-kit/build.mjs`. The review video is made and in the package
      (`/videos/weight-class-review-walkthrough.mp4`, filmed by `store/chatgpt-plugin/demo/record.cjs`).
- [ ] **Perplexity:** send the proposal in `store/mcp/perplexity-connector-email.md` to connectors@perplexity.ai from
      the support inbox (their form needs a Google sign-in).
- [ ] Watch Railway's `[mcp]` lines and the directories' dashboards for four weeks; count `ai_assistant` answers to
      "How did you hear about Weight Class?".

## 7. What decides the next step

- Phase 2 when, after four weeks listed, there are 50 or more client starts a week (`[mcp] initialize` / `discover`)
  or 5% of new sign-ups answer "ChatGPT or another AI assistant".
- If neither after eight weeks: keep phase 1 running (it costs nothing) and put the effort into the blog and the
  restaurant pages (`BLOG.md`).

## 8. Decisions for the owner

1. ~~Submit now on the railway.app address, or after a domain~~: decided 27 November 2026, the Railway address.
2. Phase 2 at all? It brings account data into third-party assistants: more privacy work, two consent screens, and
   reviewers' demo accounts.
3. Which assistant first if only one: Claude (the directory reaches Free users and approval can be fast) or ChatGPT
   (more users, slower review, identity verification).
