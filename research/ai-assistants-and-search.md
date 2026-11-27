# AI assistants and search: what gets a small app found (research, 27 November 2026)

> Two research passes on 27 November 2026, behind `AI-ASSISTANTS.md` (Weight Class's MCP server) and `BLOG.md` (the
> blog and the restaurant pages). Each claim has its source and that source's date; "(read)" marks an undated page
> read on 27 November 2026. "Unconfirmed" means no primary source said so. Vendor studies are correlations, not proof.

## 1. Getting into AI assistants (MCP)

### Where a server can be listed

**Claude's Connectors Directory**
- Submitted at claude.ai/directory/manage ("MCP connector"); any paid plan can submit, no partner program
  (claude.com/docs/directory/publish, read).
- Servers without sign-in are accepted: "OAuth 2.0 if your tools act on a user's account, or no authentication for
  public data". Every tool needs a `title` and a `readOnlyHint` or `destructiveHint`; the listing needs a docs URL, a
  privacy-policy URL, a support contact and an icon. A "Data handling" step asks whether the connector handles
  "personal health data"; what that answer triggers isn't published (claude.com/docs/connectors/building/submission,
  read).
- Review: an automatic scan, then a "Community" listing by default; some get a slower human "Verified" review; no
  fixed timeline (same page). One team was approved in about an hour
  (dev.to/quentin_wendegass/what-it-took-to-get-our-mcp-server-into-claudes-connector-directory-28c0, 2026-10-22).
- Rejected: a tool that both reads and writes, tool names over 64 characters, descriptions that steer Claude or
  "promote products and services", generic error messages, calling APIs you don't own
  (claude.com/docs/connectors/building/review-criteria, read).
- The directory policy bans ads and servers that mainly promote something, and collecting extra conversation data;
  it wants a privacy policy (collection, use, retention), a test account with sample data where there is sign-in,
  and at least three example prompts (support.claude.com/en/articles/13145358, 2026-10-27).
- Reach: directory connectors work on every plan, Free included, on web, desktop and mobile
  (support.claude.com/en/articles/11176164, November 2026). Ranking follows usage, and listed connectors can be
  suggested in chat ("Suggested Connectors"). Being in the MCP Registry doesn't make a server visible in Claude
  (claude.com/docs/connectors/directory; claude.com/docs/connectors/building/directory-vs-custom, read).
- Custom connectors by URL: Free, Pro, Max, Ultra, Team and Enterprise; "Free users are limited to one custom
  connector". Pro/Max: Customize → Connectors → + Add → Add custom connector. Team/Enterprise: an owner adds it
  under Organization settings → Connectors, members connect it (support.claude.com/en/articles/11175166, read).

**ChatGPT (listings are "plugins", in one directory shared with Codex)**
- Upload a plugin ZIP at platform.openai.com/plugins, pass domain verification (`/.well-known/openai-apps-challenge`),
  scan the tools, add test cases, submit; one review at a time; you choose when to publish; OpenAI rescans daily. "No
  authentication, OAuth, and mixed unauthenticated/OAuth access" are supported
  (developers.openai.com/plugins/deploy/submission, read).
- Needs a verified individual or business identity matching the listing (developers.openai.com/plugins/deploy/app-review,
  read); a privacy policy naming data categories, purposes, recipients, retention and user controls; a demo account
  with sample data that needs no sign-up or 2FA (where there is sign-in); readOnly, destructive and openWorld hints
  on every tool; and something ChatGPT can't already do itself (developers.openai.com/plugins/plugin-guidelines, read).
- Rules that touch us: no selling subscriptions, promoting upgrades or putting prices or trials in descriptions (a
  link to an informational plans page is allowed); plugins must suit ages 13–17; no selling or promoting
  prescription drugs (Ozempic is named); protected health information is "Restricted Data"; menu data must be content
  you "have permission to use" (plugin-guidelines, read). OpenAI's usage policy bans "promoting unhealthy dieting or
  exercise behavior to minors" and advice that needs a license without a licensed professional
  (openai.com/policies/usage-policies, effective 2026-11-20).
- ChatGPT Health (MyFitnessPal and WeightWatchers are there) is a separate area with "additional security review",
  for US users 18+ (openai.com/index/introducing-chatgpt-health, 2026-01-07, updated 2026-07-23).
- Custom MCP servers by URL: Plugins → + → Add custom MCP server; web only; full custom servers on Business and
  Enterprise/Edu, and Pro can connect "custom MCP servers with read/fetch permissions"
  (help.openai.com/en/articles/12584461, read).
- No published review time; partners called approval slow (pymnts.com, 2026-03-30, citing Bloomberg).

**Other assistants**
- Gemini: custom MCP is rolling out in Gemini Spark (blog.google, 2026-06-30); public listing through the Google
  Connected Apps Platform, a preview you apply to (developers.google.com/connected-apps, read); its policy bans ads and
  asking for conversation history (connected-apps-policy, 2026-11-14).
- Microsoft: MCP only through admin-enabled "federated connectors" in Microsoft 365 Copilot (release notes
  2026-09-23); no consumer route found (unconfirmed).
- Perplexity: users add connectors by URL; no public directory submission found (unconfirmed; its help article
  returned 404 on 27 November).
- Mistral Le Chat: Connectors → + Add Connector → Custom MCP Connector; administrator-only, and on Free, Pro and
  Student the owner is the administrator (docs.mistral.ai/le-chat/knowledge-integrations/connectors/mcp-connectors,
  read). The directory is curated, with no public form.
- Cursor and VS Code list servers for developers, not consumers.

**Registries**
- Official MCP Registry: "in preview", metadata only. A remote-only `server.json` uses
  `remotes: [{"type": "streamable-http", "url": …}]` (schema 2025-12-11); the name is `io.github.<user>/…` (GitHub
  login) or `com.<domain>/…` (DNS or HTTP check); publish with `mcp-publisher init`, `login`, `publish`
  (modelcontextprotocol.io/registry, read).
- Smithery: its proxy and accounts closed on 2026-10-31; it carries on as a directory, now part of Arcade
  (smithery.ai/future, read). Glama: submit, or claim with `glama.json`; it checks remote servers are up (glama.ai,
  read). PulseMCP: submissions paused, will pull from the official registry (pulsemcp.com/submit, 2026-09-03).
  mcp.so: a $39 listing "without review" (mcp.so/submit, read).

### Protocol and sign-in
- The current spec is 2026-07-28: stateless, no initialize handshake, no `Mcp-Session-Id`; Streamable HTTP; the old
  HTTP+SSE transport is deprecated (modelcontextprotocol.io/specification/versioning, read;
  blog.modelcontextprotocol.io/posts/2026-07-28, 2026-07-28).
- The TypeScript SDK's v2 (`@modelcontextprotocol/server`, 2.4.0, 2026-10-23) is the stable line for 2026-07-28 and
  serves 2025-era clients through a stateless fallback by default; v1 (`@modelcontextprotocol/sdk` 1.32.2) is the
  maintenance line and stops at 2025-11-25 (npm; the package README). Weight Class uses v2.
- Sign-in (phase 2): OAuth 2.1 and RFC 9728 Protected Resource Metadata are required; Client ID Metadata Documents
  (CIMD) are a SHOULD; Dynamic Client Registration is a deprecated MAY; RFC 9207 `iss` is a SHOULD
  (modelcontextprotocol.io/specification/2026-07-28/basic/authorization, read).
- Claude: no sign-in, DCR, CIMD or an Anthropic-held client; needs a 401 with `WWW-Authenticate` carrying
  `resource_metadata`; uses only the first `authorization_servers` entry; uses CIMD only when the metadata shows
  `client_id_metadata_document_supported: true` and the `none` auth method, else falls back to DCR; callback
  `https://claude.ai/api/mcp/auth_callback` (claude.com/docs/connectors/building/authentication, read). "Lazy auth":
  public tools run without sign-in and a protected tool shows a Connect card (…/lazy-authentication, read).
- ChatGPT: OAuth 2.1 (2025-11-25 auth spec), CIMD preferred, DCR still supported; per-tool `securitySchemes`
  (`noauth`, `oauth2`) mix public and signed-in tools on one server (developers.openai.com/plugins/build/auth, read);
  a stable client ID when the server returns RFC 9207 `iss` (plugins changelog, 2026-08-21).
- Better Auth 1.7 ships `@better-auth/mcp` on `@better-auth/oauth-provider`, plus `@better-auth/cimd`, for the
  2026-07-28 spec; the old `oidcProvider` plugin is gone (better-auth.com/blog/1-7, 2026-08-17). Latest 1.7.28
  (npm, 2026-11-24). DCR is off unless enabled, so the metadata must list the `none` auth method or Claude can't use
  CIMD (better-auth.com/docs/plugins/mcp, read). The plugin expects the v2 SDK.

### Competitors
- MyFitnessPal (ChatGPT Health): recipes, calorie targets and macros, no meal logging (GlobeNewswire via
  manilatimes.net, 2026-01-07). MyFitnessPal bought Cal AI (techcrunch.com, 2026-03-02); no Cal AI MCP server found.
- WeightWatchers (ChatGPT Health): GLP-1 meal ideas; members sign in to track food (weightwatchers.com, 2026-01-07).
- Cronometer, Lose It!, MacroFactor, Nutritionix: only unofficial community servers (e.g. a 65-tool Cronometer server
  on private APIs, glama.ai, read). Noom: none found. USDA FoodData Central: several community servers.
- Small trackers: Nutrition MCP (free, OAuth, says it's in Claude's directory, `log_meal`, `lookup_barcode`,
  nutrition-mcp.com, read); a rival's comparison lists Calories Club in both directories, Forkmate in Claude's, and
  IZeat, PlateLens and Splot in ChatGPT's (kovejournal.com, checked 2026-11-18).
- US chain menus: no mature server found (MacrosMap charges per call, untested). GLP-1: none found.

### Does it bring users? The evidence is thin
- About 300 ChatGPT apps were "not easy for users to find" and delivered "little traffic to partnering companies"
  (PYMNTS citing Bloomberg, 2026-03-30).
- OpenAI staff: approval doesn't guarantee directory placement, which is "signal-driven" (community.openai.com, April
  2026). Developers reported ~50 users a day falling to 1–2, or "no traffic" (community.openai.com, May 2026).
- Claude publishes no install figures; a listing sees only its own dashboard (claude.com/docs, read).
- One business-software snapshot: reads were ~76% of calls, actions ~5% (adseditor.app, 2026-11-25).

### Risks
- Anthropic's usage policy counts "recommending, starting, stopping, or adjusting a treatment or medication,
  including dose" as high-risk; nutrition "wellness content" is exempt (anthropic.com/legal/aup, read). GLP-1 tools,
  if any, only log doses and never advise on them.
- The FTC Health Breach Notification Rule covers diet apps and counts unauthorized disclosures as breaches
  (ftc.gov, 2024-04-26); Washington's My Health My Data Act needs separate consent to share consumer health data
  (atg.wa.gov, read). Both matter for phase 2 (account data), not for public menu numbers.
- USDA FoodData Central is public domain (CC0) (fdc.nal.usda.gov, read). Chain numbers are facts, taken from each
  chain's own pages (`data/chains/README.md`).

## 2. Getting cited and found (SEO and "AEO")

### What gets cited
- Google: no separate AI optimization; indexed, snippet-eligible pages with "non-commodity" content; llms.txt, special
  chunking, AI-style rewriting and special schema aren't needed
  (developers.google.com/search/docs/fundamentals/ai-optimization-guide, 2026-05-15).
- Microsoft: headings, tables, FAQ sections, data with cited sources, IndexNow for freshness
  (blogs.bing.com/webmaster, 2026-02-10); self-contained 1–2-sentence answers, nothing key in tabs, images or PDFs
  (about.ads.microsoft.com, 2025-10-08).
- Peer-reviewed GEO study: citing sources, quotations and statistics raised visibility 30–40%; keyword stuffing
  didn't; low-ranked pages gained most (arxiv.org/abs/2311.09735, KDD 2024).
- AI engines favor third-party ("earned") media over brand sites (preprint, arxiv.org/abs/2509.08919, 2025-09-10).
- JSON-LD added to 1,885 already-cited pages gave no significant lift in ChatGPT or AI Mode (ahrefs.com, 2026-05-11).
- Vendor correlations (weaker): cited pages more often have the year in the title (2× odds), an update within 12
  months (+88%), tables (+69%), first-hand experience (+45%), prices (+28%), FAQs (+26%) and an answer-first opening
  (tjrobertson.com/ai-citation-study, 2026-10-25); ChatGPT cites content ~400 days newer than Google's results
  (ahrefs.com, 2025-07-28); listicles are 21.9% of citations, articles 16.7% (wix.com, 2026-03-23).

### Technical setup
- Allow the citation bots: OAI-SearchBot and ChatGPT-User (developers.openai.com/api/docs/bots, read); PerplexityBot
  and Perplexity-User (docs.perplexity.ai, read); Claude-SearchBot and Claude-User (support.claude.com/en/articles/8896518,
  read); Googlebot covers AI Overviews and AI Mode (developers.google.com/search/docs/appearance/ai-features, read);
  Bingbot for Bing and Copilot, and avoid NOARCHIVE/NOCACHE (searchenginejournal.com, 2026-02-27); Applebot for Siri,
  Spotlight and Safari (support.apple.com/en-us/119829, 2026-09-04).
- Training-only bots: GPTBot, ClaudeBot, Applebot-Extended; Google-Extended covers Gemini training and grounding in
  Gemini apps, not Search (developers.google.com/search/docs/crawling-indexing/google-common-crawlers, read). Whether
  allowing them helps citations: unconfirmed.
- Don't let the host or a CDN block those bots (help.openai.com, read); keep Search Console's "Search generative AI"
  setting on "included" (support.google.com/webmasters/answer/16908024, read).
- llms.txt: Google says it isn't needed (developers.google.com/search/updates, 2026-06-15); 97% of llms.txt files got
  no requests (ahrefs.com, 2026-06-15); OpenAI, Perplexity and Anthropic don't say their bots read it.
- Sitemaps: absolute canonical URLs, accurate lastmod, listed in robots.txt; priority and changefreq are ignored
  (developers.google.com, read; blogs.bing.com, 2025-07-31).
- IndexNow reaches Bing, Yandex, Seznam, Naver, Yep, Internet Archive and Amazonbot, not Google
  (indexnow.org/searchengines.json, read). Bing Webmaster Tools' AI Performance report shows Copilot and Bing
  citations, not ChatGPT (blogs.bing.com, 2026-06-16). ChatGPT's reliance on Bing is unclear: one study found 87% of
  its citations in Bing's top 20 (seerinteractive.com, 2025-02-06), another 8% in the top 10 (ahrefs.com,
  2025-08-11).
- Measure with Search Console's Generative AI report (impressions only; developers.google.com/search/blog, 2026-06-03).
- Structured data helps parsing, with no proven citation lift: BlogPosting with an author, datePublished and
  dateModified, images in 16:9, 4:3 and 1:1 (developers.google.com/search/docs/appearance/structured-data/article,
  read); Organization and BreadcrumbList. FAQ rich results ended on 2026-05-07, the markup does no harm
  (searchenginejournal.com, 2026-05-10). MobileApplication needs a price and ratings, and App Store ratings can't be
  reused (developers.google.com, read). Menu, MenuItem and NutritionInformation are valid schema.org but no Google
  feature: the visible tables matter more.
- A self-referencing absolute canonical that matches the sitemap; og:title, og:description, og:image; Core Web
  Vitals at the 75th percentile (LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1, web.dev, 2024-10-31). GPTBot, ClaudeBot and
  PerplexityBot don't run JavaScript (vercel.com, 2024-12-17): plain HTML suits them.

### Google's rules
- AI-assisted writing is allowed; fact-check it, and say how content was made where readers would wonder
  (developers.google.com/search/docs/fundamentals/using-gen-ai-content, updated 2026-10-01). Manipulating AI answers is
  spam (changelog, 2026-05-15); Bing treats "artificially engineered language" and prompt injection as abuse
  (searchenginejournal.com, 2026-02-27).
- Health is YMYL: "Some types of YMYL information and advice must come from experts"; show who runs the site and how
  to reach them (guidelines.raterhub.com, 2025-09-11). Medication pages need expert review; restaurant picks can rest
  on data.
- Google "strongly" encourages bylines and warns against changing dates without real changes
  (developers.google.com/search/docs/fundamentals/creating-helpful-content, read).
- Programmatic pages: scaled content abuse is pages made "for the primary purpose of manipulating search rankings";
  doorways are near-duplicates for similar queries; affiliates must "add value by offering meaningful content or
  features" (developers.google.com/search/docs/essentials/spam-policies, read). John Mueller: programmatic SEO "often
  leads to a site that's either spam, borderline spam, or low quality" (seroundtable.com, 2026-09-07). What keeps ours
  on the right side: chain-specific sorting, a source and checked date for every item, a methods page, written
  posts, and noindex on thin chains.

### Topics and competitors
- 11% of US adults take GLP-1s for weight loss, up from 3% in 2024 (news.gallup.com, 2026-07-07). Chipotle labels
  bowls "GLP-1 Friendly" (chipotle.com/glp-1-support, read). Search volumes: unconfirmed (check Keyword Planner).
- Who ranks today (a web-search proxy on 27 November, not Google's own results): the chains' own pages; Eat This Not
  That and magazines syndicated on Yahoo and AOL; Noom's blog; Ro, Hers, SingleCare and Safeway for eating on
  Ozempic; news sites for "GLP-1 friendly". MyFitnessPal and Cal AI didn't appear.
- Publishing frequency isn't a ranking factor (seroundtable.com, 2023-01-17). A low-authority site wins with its own
  data explained on a methods page, earned coverage (press, genuine Reddit and YouTube activity; "inauthentic
  mentions" don't help), and Google's preferred sources (developers.google.com/search/docs/appearance/preferred-sources,
  read).

### Unconfirmed
Whether Claude's web search still uses Brave (2025 evidence only: techcrunch.com, 2025-03-21); ChatGPT's 2026
reliance on Bing; keyword volumes; whether allowing training bots or adding medical review helps.
