# EatME — the blog and the restaurant pages (v2.9 plan)

> Written 27 November 2026, from `research/ai-assistants-and-search.md` §2. Read it with `AI-ASSISTANTS.md` (the same
> goal inside AI assistants) and `legal/README.md` (the rest of the website). People see **Weight Class**; the code
> keeps EatME. Tick the boxes here as parts ship and add them to `PLAN.md`.
>
> **Status, 27 November 2026: built** (`server/site.mjs`, `content/`, `legal/site.css`): 100 restaurant pages, three
> posts, two pages, sitemap, robots.txt, llms.txt and an Atom feed, checked in a browser at phone and desktop width.

## 1. The idea

Search engines and AI answers (Google's AI Overviews, ChatGPT search, Perplexity, Copilot) cite pages that answer a
question directly, with tables and numbers that have a source. Weight Class has the numbers: every item of 100 US
chains from the chain's own nutrition information, with the page and the day. That is the "non-commodity" content
Google asks for, and nobody else publishes it sorted by protein per calorie with a source on every line.

**What to expect.** A new site on a railway.app address has no authority; AI engines favor third-party coverage and
big brands. Expect months, not weeks, and expect most of the wins from the restaurant pages and data posts that are
cited elsewhere, not from posting often (frequency isn't a ranking factor).

## 2. What's built

| URL | From | What it is |
| --- | --- | --- |
| `/restaurants` | `data/chains.json` | Every chain A–Z with its item count |
| `/restaurants/<slug>` | `data/chains.json` | One chain: an answer-first summary, "Most protein per calorie", "Under 500 calories with 25 g of protein or more", "Drinks with the most protein", "Fewest calories" (meals with 10 g of protein or more), the full list by section, where the numbers come from, questions and answers |
| `/restaurants/how-we-get-the-numbers` | `content/pages/restaurant-numbers.md` | The method: the chain's own site only, two AI drafts compared by code, a person for every disagreement and a sample, the recheck |
| `/ai-assistants` | `content/pages/ai-assistants.md` | The MCP server for people and for directory reviewers |
| `/blog`, `/blog/<slug>` | `content/blog/*.md` | Posts, newest first |
| `/blog/feed.xml` | the posts | Atom feed |
| `/sitemap.xml`, `/robots.txt`, `/llms.txt` | all of the above | For crawlers |

- Rendered once when the server starts (`buildSite` in `server/site.mjs`, called by `server/index.mjs`), served from
  memory. A broken post is logged and skipped; the rest of the site still serves. `npm run site:check` builds
  everything and fails on any warning: run it before committing a post.
- Plain HTML with `style.css` and `site.css`: no JavaScript, no cookies, no analytics, like the legal pages.
- Meal lists leave out kids' menus, add-ons, à la carte proteins, buns and breads (`EXTRA_SECTION`); they stay in
  the full list. Chains with fewer than 20 items (`THIN_MENU`) get `noindex, follow` and stay out of the sitemap and
  llms.txt.
- Every page: a self-referencing canonical from `SITE_URL` (the railway.app address until the domain), Open Graph,
  and JSON-LD: BreadcrumbList; WebPage or CollectionPage; on chain pages an ItemList of MenuItems with
  NutritionInformation and a FAQPage; on posts BlogPosting with the Organization as author and publisher.
- Restaurant titles carry the year of the latest check ("Chick-fil-A nutrition 2026: …"), from the data, never
  from the calendar: a date changes only when the numbers do.

## 3. Writing a post

`content/blog/YYYY-MM-DD-the-slug.md` (the date in the name is dropped from the URL):

```markdown
---
title: The Starbucks drinks with the most protein
description: One or two sentences: the answer, for search results and link previews.
date: 2026-11-27
updated: 2026-12-04        # only when the content really changed
cta: Ordering a protein latte?   # the line above the app's call to action
---

**The short answer:** the answer in two sentences, with its numbers.

{{items chain=starbucks kind=drink min_protein_g=12 sort=protein_per_calorie limit=25}}
```

- `{{items …}}` on its own line becomes a table from `data/chains.json`, every name linking to its source:
  `chain=` (a slug, several with `|`, or `*` for all), `kind=` (`main|side|drink|dessert|extra`), `match=` (words of
  the name, `|` between them), `exclude=` (words of menu sections to leave out), `max_calories=`, `min_calories=`,
  `min_protein_g=`, `sort=` (`protein_per_calorie`, `most_protein`, `fewest_calories`), `per_chain=`, `limit=`.
  Sizes of one dish show once. A table that finds nothing is a warning.
- `{{site}}` becomes the site's address. `draft: true` keeps a post off the site.
- Pages that aren't posts go in `content/pages/` with `path:` and `updated:` instead of `date:`.

### How a post is written

The writing method follows the open-source SEO skills in [Illyism/seo-skills](https://github.com/Illyism/seo-skills)
(MIT), adapted to these rules:

1. **Title** (`seo-title-optimization`): the main search phrase first, 40 to 55 characters, a count for lists
   ("30 high-protein fast-food meals under 500 calories"), the same topic in the title, the description and the URL.
   The slug doesn't change later for a year or a count.
2. **Opening** (`intro`, `unslop-seo`): the answer with its numbers in the first 40 words ("**The short answer:**
   …"), then two or three short sentences on what the list covers and how it's sorted, then an "**On this page:**"
   list linking to the sections. Two to four bold words, no more.
3. **Sections** (`unslop-seo`): headings in sentence case, most of them the question a reader would type
   ("Which Chick-fil-A sandwich has the most protein?"), each followed by a one- or two-sentence answer before any
   detail, so an answer engine can quote the section on its own.
4. **Grounding** (`unslop-seo`, phase 1): every number in the prose is checked against the chain's own page or guide
   before publishing, and the post says on which day. A number that can't be checked stays in the generated table
   (the data's own two-draft check) and out of the prose.
5. **Writing check** (`unslop-seo`'s 20-point table): `npm run site:check` flags dashes, curly quotes, AI
   vocabulary, puffery, filler ("in this post", "let's dive") and our banned words in every post and page. Then read
   the post once more for what a pattern can't see: passive voice, padded lists of three, the same thing called by
   different names, sentences over 30 words.
6. **Links** (`internal-linking`): each post links the chain pages it uses and one or two other posts. Chain pages
   list the posts whose tables show the chain or that link to it ("From the blog"), built automatically.

### Rules for every post

- **Answer first**: a bold "short answer" with the numbers in the first lines, then tables, then the detail, then
  questions in the reader's words, then sources.
- **Every number from a primary source**: the chain's own page (through `{{items}}` wherever possible, so the post
  and the data can't disagree), the product's label, USDA FoodData Central, the FDA. Numbers typed into the prose are
  checked against the table before publishing. No numbers from copy sites, news write-ups or AI.
- **Words people see**: "Weight Class"; never "healthy", "guilt free", "safe", "accurate" or "verified"; no shame,
  no "cheat", no before-and-after bodies, no extreme deficits, nothing aimed at minors. Item names stay as the chain
  prints them (First Watch's "Healthy Turkey" is its name, not our claim).
- **Health (YMYL)**: restaurant picks rest on the data. Anything about medicines (GLP-1s included) names what the
  medicine's own label or the FDA says, gives no dosing or eating advice for a condition, and needs a qualified
  reviewer before it's published. Say how a post was made where a reader would wonder (Google's guidance on
  AI-assisted content); a person checks every post.
- **Dates**: `updated` only when the content changed.
- **Links**: each post links to the chain pages it uses and to one or two other posts; chain pages link back
  through the restaurant list.

## 4. Crawlers

- `robots.txt` allows everyone except `/api/` and `/test-menu`, and names the sitemap. That includes the citation
  bots (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Googlebot, Bingbot, Applebot) and
  the training-only bots (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot). Allowing training is a
  choice: it may put Weight Class in what models know, and nobody has shown it helps citations. To opt out, add a
  `User-agent: GPTBot` / `Disallow: /` group per bot in `robots()` (server/site.mjs).
- `llms.txt` lists the restaurant pages, posts and the MCP server. Kept because it costs nothing; Google says it isn't
  needed and few crawlers read it.
- The sitemap has absolute URLs and real `lastmod` dates (the latest check of a chain, a post's `updated`), and
  leaves out noindex pages.
- IndexNow (Bing, Copilot, Yandex and others, not Google): set `INDEXNOW_KEY` on Railway (any 32 letters and digits;
  the server serves `/<key>.txt`), then after a deploy that changes pages run
  `INDEXNOW_KEY=… SITE_URL=https://api-production-174d.up.railway.app npm run site:indexnow` (pages changed in the last 7 days;
  `-- --all` for every page, once at launch).

## 5. Owner's steps

- [x] The site stays on the Railway address, `https://api-production-174d.up.railway.app` (decided 27 November 2026): canonical URLs,
      the sitemap and the listings use it, and `SITE_URL` stays unset. A custom domain later would be attached to
      the same Railway service, with `SITE_URL` set to it.
- [ ] Google Search Console: add a **URL-prefix** property for the Railway address (a railway.app address can't be
      verified by DNS), choose the HTML-file method, and send Claude the file's name (`google….html`): it sets
      `GOOGLE_SITE_VERIFICATION_FILE` on Railway and the server serves the file. (Not from Railway's dashboard while
      the 22 October secret changes are staged there: its Deploy would apply them too.) Submit `/sitemap.xml` and keep the "Search generative AI" setting
      on "included"; its Generative AI report shows AI impressions.
- [ ] Bing Webmaster Tools: import the site from Search Console (no second check), or send Claude the code in
      Bing's `BingSiteAuth.xml` (it sets `BING_SITE_AUTH`). Its AI Performance report shows Copilot citations.
- [x] IndexNow: `INDEXNOW_KEY` set on Railway and all 109 pages sent on 27 November 2026 (202 Accepted). After a
      deploy that changes pages: `INDEXNOW_KEY=… SITE_URL=https://api-production-174d.up.railway.app npm run site:indexnow`.
- [ ] Google's preferred sources: once indexed, share the "add as a preferred source" link with existing users.
- [ ] A named author with a short bio page helps (Google "strongly" encourages bylines). Until then posts say "By the
      Weight Class team". Never a made-up person.
- [ ] Earned coverage: offer the data (for example "the 25 highest-protein fast-food meals under 500 calories")
      to food and fitness writers, and answer real questions on Reddit with a link only where it helps; no fake
      accounts or paid mentions.

## 6. Posts to write next

1. High-protein orders at each of the 10 biggest chains we have (one post each, from the chain pages' tables, with
   a few written lines of what to order and what to skip).
2. Chipotle and Taco Bell once their menus are checked (`data/chains/README.md`); they are among the most asked.
3. "Under 400 calories" at breakfast chains (Dunkin', Starbucks, First Watch, Waffle House, Denny's).
4. Eating out on a GLP-1 medicine: smaller portions and protein first, from the chains' numbers and the medicines'
   own labels; written with a qualified reviewer (§3).
5. Protein per calorie explained: why it ranks the lists, and its limits.

## 7. What decides more work

Search Console impressions and clicks per page after eight weeks, Bing's AI Performance citations, and the `search`
and `ai_assistant` answers to "How did you hear about Weight Class?". If chain pages get impressions, add chains and
posts for them; if posts don't, write fewer and better ones.
