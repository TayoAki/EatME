// The blog and the restaurant pages (BLOG.md), rendered once when the server starts:
//   /blog, /blog/<slug>        posts from content/blog/*.md (front matter + Markdown)
//   /blog/feed.xml             Atom feed of the posts
//   /restaurants, /restaurants/<slug>
//                              every chain in data/chains.json with its own published numbers, sorted
//   /sitemap.xml, /robots.txt, /llms.txt
// Plain HTML with style.css + site.css, like the legal pages: no JavaScript, no cookies, no analytics.
// `node server/site.mjs --check` builds everything and fails on any warning (a post's table that finds nothing).
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Marked } from 'marked';

export const APP_URL = 'https://apps.apple.com/app/weight-class/id6816738487';
/** The server's Railway address until the site has its own domain (SITE_URL, no trailing slash). */
const DEFAULT_SITE_URL = 'https://api-production-174d.up.railway.app';
const FDA_MENU_LABELING = 'https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/menu-labeling-requirements';
/** Chains with fewer items than this get a page marked noindex, left out of the sitemap and llms.txt. */
const THIN_MENU = 20;

// ── helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const slugify = (text) =>
  String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&[a-z]+;/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const DATE = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
/** "2026-10-22" → "October 22, 2026". */
const longDate = (iso) => DATE.format(new Date(`${iso}T00:00:00Z`));

/** JSON-LD inside a <script>: no "</script>" can close it early. */
const jsonLd = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

/** "Starbucks'", "Chick-fil-A's", and "McDonald's" as it is. */
const possessive = (name) => (/['’]s$/i.test(name) ? name : /s$/i.test(name) ? `${name}'` : `${name}'s`);
const num = (value) => (value === undefined || value === null ? '—' : Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10));
const protein = (item) => item.nutrients.protein ?? 0;
const perCalorie = (item) => protein(item) / Math.max(item.calories, 1);
const maxOf = (dates) => dates.reduce((a, b) => (b > a ? b : a), '');
const minOf = (dates) => dates.reduce((a, b) => (b < a ? b : a), dates[0] ?? '');

/** The first item of each name (sizes of one dish sort together: keep one). */
function oncePerName(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = `${item.chainSlug}|${item.name.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const SORTS = {
  protein_per_calorie: (a, b) => perCalorie(b) - perCalorie(a) || protein(b) - protein(a),
  most_protein: (a, b) => protein(b) - protein(a) || a.calories - b.calories,
  fewest_calories: (a, b) => a.calories - b.calories || protein(b) - protein(a),
};

/** The items a list asks for: the same filters as the MCP tools (src/lib/server/mcp.ts). */
function selectItems(items, { kind, match, exclude, max_calories, min_calories, min_protein_g, sort = 'protein_per_calorie', limit = 10, per_chain }) {
  const words = match ? String(match).toLowerCase().split('|') : null;
  // Words of menu sections to leave out: "kid|add|optional" keeps add-ons and kids' meals off a list of meals.
  const skip = exclude ? String(exclude).toLowerCase().split('|') : [];
  let out = items.filter(
    (item) =>
      (!kind || kind === 'any' || String(kind).split('|').includes(item.kind)) &&
      (!words || words.some((w) => item.name.toLowerCase().includes(w))) &&
      !skip.some((w) => item.section.toLowerCase().includes(w)) &&
      (max_calories === undefined || item.calories <= Number(max_calories)) &&
      (min_calories === undefined || item.calories >= Number(min_calories)) &&
      (min_protein_g === undefined || protein(item) >= Number(min_protein_g)),
  );
  if (!SORTS[sort]) throw new Error(`unknown sort "${sort}"`);
  out = oncePerName([...out].sort(SORTS[sort]));
  if (per_chain) {
    const count = new Map();
    out = out.filter((item) => {
      const n = (count.get(item.chainSlug) ?? 0) + 1;
      count.set(item.chainSlug, n);
      return n <= Number(per_chain);
    });
  }
  return out.slice(0, Number(limit));
}

/** "checked October 22, 2026" or "checked October 21 to 23, 2026" style, from the items' own dates. */
function checkedText(items) {
  const dates = items.map((i) => i.checkedOn);
  const first = minOf(dates);
  const last = maxOf(dates);
  return first === last ? `checked ${longDate(last)}` : `checked between ${longDate(first)} and ${longDate(last)}`;
}

// ── tables ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** A table of items with their own numbers; each name links to the page its numbers come from. */
function itemsTable(items, { showChain = false, caption } = {}) {
  const rows = items
    .map(
      (i) => `<tr>${showChain ? `<td>${esc(i.chain)}</td>` : ''}<th scope="row"><a href="${esc(i.sourceUrl)}" rel="nofollow">${esc(i.name)}</a><span class="serving">${esc(i.serving)}</span></th><td>${i.calories}</td><td>${num(i.nutrients.protein)}</td><td>${num(i.nutrients.carbs)}</td><td>${num(i.nutrients.fat)}</td><td>${num(i.nutrients.sugars)}</td></tr>`,
    )
    .join('');
  return `<div class="table-wrap"><table class="nutrition">${caption ? `<caption>${esc(caption)}</caption>` : ''}<thead><tr>${showChain ? '<th scope="col">Restaurant</th>' : ''}<th scope="col">Item</th><th scope="col">Calories</th><th scope="col">Protein (g)</th><th scope="col">Carbs (g)</th><th scope="col">Fat (g)</th><th scope="col">Sugars (g)</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/** A chain's whole menu, one table per section, with fiber and sodium too. */
function menuTables(items, linkEach) {
  const sections = new Map();
  for (const item of items) {
    if (!sections.has(item.section)) sections.set(item.section, []);
    sections.get(item.section).push(item);
  }
  return [...sections]
    .map(([section, list]) => {
      const rows = list
        .map((i) => {
          const name = linkEach ? `<a href="${esc(i.sourceUrl)}" rel="nofollow">${esc(i.name)}</a>` : esc(i.name);
          const n = i.nutrients;
          return `<tr><th scope="row">${name}<span class="serving">${esc(i.serving)}</span></th><td>${i.calories}</td><td>${num(n.protein)}</td><td>${num(n.carbs)}</td><td>${num(n.fat)}</td><td>${num(n.fiber)}</td><td>${num(n.sugars)}</td><td>${num(n.sodium)}</td></tr>`;
        })
        .join('');
      return `<h3 id="${slugify(section)}">${esc(section)}</h3><div class="table-wrap"><table class="nutrition"><thead><tr><th scope="col">Item</th><th scope="col">Calories</th><th scope="col">Protein (g)</th><th scope="col">Carbs (g)</th><th scope="col">Fat (g)</th><th scope="col">Fiber (g)</th><th scope="col">Sugars (g)</th><th scope="col">Sodium (mg)</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    })
    .join('\n');
}

// ── page frame ───────────────────────────────────────────────────────────────────────────────────────────────────

function frame(base, { title, description, pathname, body, data = [], ogType = 'website', current, image, noindex = false }) {
  const url = `${base}${pathname}`;
  const nav = [
    ['/blog', 'Blog', 'blog'],
    ['/restaurants', 'Restaurants', 'restaurants'],
  ]
    .map(([href, label, key]) => `<li><a href="${href}"${current === key ? ' aria-current="page"' : ''}>${label}</a></li>`)
    .join('');
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <link rel="canonical" href="${esc(url)}" />${noindex ? '\n    <meta name="robots" content="noindex, follow" />' : ''}
    <meta name="color-scheme" content="light" />
    <meta name="theme-color" content="#FFFFFF" />
    <meta name="apple-itunes-app" content="app-id=6816738487" />
    <meta property="og:type" content="${ogType}" />
    <meta property="og:site_name" content="Weight Class" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:image" content="${esc(image ?? `${base}/images/og.png?v=2`)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" type="image/png" href="/images/app-icon.png" />
    <link rel="apple-touch-icon" href="/images/app-icon.png" />
    <link rel="alternate" type="application/atom+xml" title="Weight Class blog" href="/blog/feed.xml" />
    <link rel="stylesheet" href="/style.css" />
    <link rel="stylesheet" href="/site.css" />
    ${data.map(jsonLd).join('\n    ')}
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>

    <header class="site-header">
      <div class="container nav">
        <a class="brand" href="/">
          <img src="/images/logo.png" width="32" height="32" alt="" />
          <span>Weight Class</span>
        </a>
        <nav aria-label="Site">
          <ul class="nav-links">${nav}</ul>
        </nav>
      </div>
    </header>

    <main id="main" class="legal">
${body}
    </main>

    <footer class="site-footer">
      <div class="container">
        <div class="footer-top">
          <div>
            <a class="footer-brand" href="/">
              <img src="/images/logo.png" width="30" height="30" alt="" />
              <span>Weight Class</span>
            </a>
            <p class="footer-tagline">AI calorie tracking, made effortless.</p>
          </div>
          <nav aria-label="Footer">
            <ul class="footer-links" role="list">
              <li><a href="/blog">Blog</a></li>
              <li><a href="/restaurants">Restaurant nutrition</a></li>
              <li><a href="/support">Support</a></li>
              <li><a href="/privacy">Privacy Policy</a></li>
              <li><a href="/terms">Terms of Service</a></li>
              <li><a href="/health-data">Consumer Health Data Privacy Policy</a></li>
              <li><a href="/delete-account">Delete your account</a></li>
              <li><a href="mailto:support@ugcmediakits.com">support@ugcmediakits.com</a></li>
            </ul>
          </nav>
        </div>
        <div class="footer-bottom">
          <p>© ${new Date().getUTCFullYear()} UGC Mediakits</p>
          <p>This website uses no cookies and no analytics.</p>
        </div>
      </div>
    </footer>
  </body>
</html>
`;
}

const appCta = (line) => `<aside class="app-cta">
  <p><strong>${esc(line)}</strong> Weight Class logs these same items with the chain's own numbers, and a photo, a description or a barcode for everything else.</p>
  <p><a class="btn" href="${APP_URL}">Get Weight Class for iPhone</a></p>
</aside>`;

const organization = (base) => ({
  '@type': 'Organization',
  '@id': `${base}/#organization`,
  name: 'Weight Class',
  url: `${base}/`,
  logo: `${base}/images/app-icon.png`,
});

const breadcrumbs = (base, trail) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: trail.map(([name, pathname], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${base}${pathname}` })),
});

const menuItemLd = (item) => ({
  '@type': 'MenuItem',
  name: item.name,
  nutrition: {
    '@type': 'NutritionInformation',
    servingSize: item.serving,
    calories: `${item.calories} calories`,
    ...(item.nutrients.protein !== undefined ? { proteinContent: `${num(item.nutrients.protein)} g` } : {}),
    ...(item.nutrients.carbs !== undefined ? { carbohydrateContent: `${num(item.nutrients.carbs)} g` } : {}),
    ...(item.nutrients.fat !== undefined ? { fatContent: `${num(item.nutrients.fat)} g` } : {}),
    ...(item.nutrients.fiber !== undefined ? { fiberContent: `${num(item.nutrients.fiber)} g` } : {}),
    ...(item.nutrients.sugars !== undefined ? { sugarContent: `${num(item.nutrients.sugars)} g` } : {}),
    ...(item.nutrients.sodium !== undefined ? { sodiumContent: `${num(item.nutrients.sodium)} mg` } : {}),
  },
});

const faqLd = (pairs) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: pairs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

// ── restaurants ──────────────────────────────────────────────────────────────────────────────────────────────────

/** "Grilled Nuggets (8 ct, 95g, 130 calories, 25 g protein)": the size only when it says something. */
function named(item) {
  const plain = /^1(\s+(serving|each|piece|item|order|sandwich|salad|burrito|bowl|wrap|taco))?s?\.?$/i.test(item.serving.trim());
  const size = plain ? '' : `${item.serving.trim().replace(/\s*\(([^)]*)\)/g, ', $1')}, `;
  return `${item.name} (${size}${item.calories} calories, ${num(protein(item))} g protein)`;
}
/** "A; B; and C": the parts have commas of their own. */
const andList = (parts) => (parts.length <= 1 ? parts.join('') : parts.length === 2 ? `${parts[0]} and ${parts[1]}` : `${parts.slice(0, -1).join('; ')}; and ${parts.at(-1)}`);

/**
 * Menu sections that are parts of a meal, not meals: kids' menus, add-ons, à la carte proteins, buns and breads.
 * Their items stay in the full list but not in the lists of meals ("Bacon, 50 calories" is no meal).
 */
const EXTRA_SECTION = /\bkid|\b(optional|complements?|add|add-ons?|a la carte|ala carte|ingredients|protein only|protein options|proteins|buns?|breads?|bread options|catering)\b/i;

function restaurantPage(base, chain, items, related = []) {
  const pathname = `/restaurants/${chain.slug}`;
  const mains = items.filter((i) => i.kind === 'main' && !EXTRA_SECTION.test(i.section));
  const pool = mains.length >= 3 ? mains : items;
  const poolWord = pool === mains ? 'meal' : 'item';
  // Away from meals (a dessert or coffee chain), a 1,500-calorie shake can top protein per calorie: cap it.
  const dense = selectItems(pool, { min_protein_g: 15, min_calories: 100, ...(pool === mains ? {} : { max_calories: 600 }), sort: 'protein_per_calorie', limit: 10 });
  const lean = mains.length >= 3 ? selectItems(mains, { max_calories: 500, min_protein_g: 25, sort: 'most_protein', limit: 10 }) : [];
  const drinks = selectItems(items, { kind: 'drink', min_protein_g: 10, sort: 'most_protein', limit: 8 });
  // A "meal" with almost no protein is a fruit cup, a dressing or a side by another name.
  const light = selectItems(pool, { min_calories: 1, ...(pool === mains ? { min_protein_g: 10 } : {}), sort: 'fewest_calories', limit: 10 });
  const lightWhat = pool === mains ? 'meal with 10 g of protein or more' : 'item';
  const sources = [...new Set(items.map((i) => i.sourceUrl))];
  const guide = chain.guideUrl || (sources.length === 1 ? sources[0] : null);
  const checked = checkedText(items);
  const lastChecked = maxOf(items.map((i) => i.checkedOn));

  const summary = [
    `Weight Class has ${items.length} ${chain.name} item${items.length === 1 ? '' : 's'} from ${possessive(chain.name)} own nutrition information, ${checked}.`,
    dense.length >= 3 ? `Most protein per calorie: ${andList(dense.slice(0, 3).map(named))}.` : '',
    light.length ? `The lowest-calorie ${lightWhat} is ${named(light[0])}.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const faq = [];
  if (dense.length >= 1) faq.push([`What has the most protein per calorie at ${chain.name}?`, `${andList(dense.slice(0, 3).map(named))}, from ${possessive(chain.name)} own nutrition information.`]);
  if (lean.length >= 1) faq.push([`What can I get at ${chain.name} under 500 calories with at least 25 g of protein?`, `${andList(lean.slice(0, 3).map(named))}.`]);
  if (light.length >= 1) faq.push([`What is the lowest-calorie ${lightWhat} at ${chain.name}?`, `${named(light[0])}, as ${chain.name} publishes it for the standard recipe.`]);
  faq.push([
    `Where do these ${chain.name} numbers come from?`,
    `From ${possessive(chain.name)} own published nutrition information${guide ? ` (${guide})` : ''}, ${checked}. US restaurant chains with 20 or more locations have to make calories and other nutrition information available. The numbers are for standard recipes: changes to an order change them.`,
  ]);

  const lists = [
    dense.length >= 3 ? `<h2 id="most-protein-per-calorie">Most protein per calorie</h2>\n<p>${possessive(chain.name)} ${poolWord}s with 15 g of protein or more, sorted by grams of protein per calorie.</p>\n${itemsTable(dense)}` : '',
    lean.length >= 3 ? `<h2 id="under-500-calories">Under 500 calories with 25 g of protein or more</h2>\n${itemsTable(lean)}` : '',
    drinks.length >= 3 ? `<h2 id="drinks-with-protein">Drinks with the most protein</h2>\n${itemsTable(drinks)}` : '',
    light.length >= 3
      ? `<h2 id="fewest-calories">Fewest calories</h2>\n<p>The lowest-calorie ${pool === mains ? 'meals with 10 g of protein or more' : 'items'} on ${possessive(chain.name)} list.</p>\n${itemsTable(light)}`
      : '',
  ].filter(Boolean);

  const body = `      <article class="doc wide">
        <nav class="crumbs" aria-label="Breadcrumb"><a href="/restaurants">Restaurants</a></nav>
        <h1>${esc(chain.name)} nutrition</h1>
        <p class="updated">${items.length} items · ${esc(checked[0].toUpperCase() + checked.slice(1))}</p>
        <p class="intro answer">${esc(summary)}</p>
${lists.join('\n')}
        <h2 id="full-menu">The full list</h2>
        <p>Every ${chain.name} item Weight Class has, by section of the menu.${sources.length > 1 ? ' Each name links to the page its numbers come from.' : ''}</p>
${menuTables(items, sources.length > 1)}
        <h2 id="about-these-numbers">About these numbers</h2>
        <p>They are ${esc(possessive(chain.name))} own${guide ? ` <a href="${esc(guide)}" rel="nofollow">published nutrition information</a>` : ' published nutrition information'}, ${esc(checked)}, for the standard recipe of each item. Restaurant chains in the US with 20 or more locations have to make calories and other nutrition information available (<a href="${FDA_MENU_LABELING}">FDA menu labeling requirements</a>). Sauces, sizes and swaps change the numbers, and chains change recipes: check the chain's own page for anything you need to be sure of.</p>
        <h2 id="questions">Questions</h2>
${faq.map(([q, a]) => `        <h3>${esc(q)}</h3>\n        <p>${esc(a)}</p>`).join('\n')}
${related.length ? `        <h2 id="from-the-blog">From the blog</h2>\n        <ul>\n${related.map((p) => `          <li><a href="/blog/${p.slug}">${esc(p.meta.title)}</a></li>`).join('\n')}\n        </ul>` : ''}
${appCta(`Eating at ${chain.name}?`)}
      </article>`;

  const title = `${chain.name} nutrition ${lastChecked.slice(0, 4)}: calories and protein, sorted`;
  // A handful of items is not a menu: the page serves the app's links but stays out of search (BLOG.md §5).
  const noindex = items.length < THIN_MENU;
  const description = `Calories, protein, carbs, fat, sugars and sodium for ${items.length} ${chain.name} items, from ${possessive(chain.name)} own nutrition information (${checked}). Sorted by protein per calorie.`;
  const data = [
    breadcrumbs(base, [
      ['Restaurants', '/restaurants'],
      [chain.name, pathname],
    ]),
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      url: `${base}${pathname}`,
      description,
      dateModified: lastChecked,
      about: { '@type': 'Brand', name: chain.name },
      ...(guide ? { isBasedOn: guide } : {}),
      publisher: organization(base),
    },
    ...(dense.length
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: `Most protein per calorie at ${chain.name}`,
            itemListElement: dense.map((item, i) => ({ '@type': 'ListItem', position: i + 1, item: menuItemLd(item) })),
          },
        ]
      : []),
    faqLd(faq),
  ];
  return { pathname, lastmod: lastChecked, noindex, html: frame(base, { title, description, pathname, body, data, current: 'restaurants', noindex }) };
}

function restaurantsIndex(base, chains) {
  const pathname = '/restaurants';
  const rows = [...chains]
    .sort((a, b) => a.chain.name.localeCompare(b.chain.name))
    .map(({ chain, items }) => `<li><a href="/restaurants/${chain.slug}">${esc(chain.name)}</a> <span class="count">${items.length} items</span></li>`)
    .join('\n');
  const total = chains.reduce((n, c) => n + c.items.length, 0);
  const body = `      <article class="doc wide">
        <p class="eyebrow">Restaurant nutrition</p>
        <h1>Calories and protein at ${chains.length} restaurant chains</h1>
        <p class="intro answer">${total.toLocaleString('en-US')} menu items from ${chains.length} US restaurant chains, each with the chain's own published calories, protein, carbs, fat, sugars and sodium, the page they come from and the day they were checked. Each chain's page sorts its menu by protein per calorie.</p>
        <ul class="chain-list" role="list">
${rows}
        </ul>
        <p><a href="/restaurants/how-we-get-the-numbers">How we get these numbers</a>. Weight Class uses the same numbers when you log one of these items in the app, and AI assistants such as Claude and ChatGPT can look them up through <a href="/ai-assistants">Weight Class for AI assistants</a>.</p>
${appCta('Track restaurant meals in seconds.')}
      </article>`;
  const title = `Restaurant nutrition: calories and protein at ${chains.length} chains`;
  const description = `Calories, protein, carbs and fat for ${total.toLocaleString('en-US')} menu items at ${chains.length} US restaurant chains, from each chain's own nutrition information.`;
  const data = [
    breadcrumbs(base, [['Restaurants', pathname]]),
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: title,
      url: `${base}${pathname}`,
      description,
      publisher: organization(base),
    },
  ];
  const lastmod = maxOf(chains.map((c) => maxOf(c.items.map((i) => i.checkedOn))));
  return { pathname, lastmod, html: frame(base, { title, description, pathname, body, data, current: 'restaurants' }) };
}

// ── blog ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The writing check from unslop-seo (github.com/Illyism/seo-skills, content/unslop-seo/SKILL.md, MIT): dashes, curly
 * quotes, AI vocabulary, puffery and filler phrases in a post or page, outside code fences (BLOG.md §3).
 */
const SLOP = new RegExp(
  [
    '[\\u2013\\u2014\\u201c\\u201d\\u2018\\u2019]',
    '(?<=[A-Za-z0-9,)]) - (?=[A-Za-z0-9(])',
    "\\bnot (just|only) [^.]{1,60}?(\\bbut\\b|[,;] it'?s\\b)|\\bit'?s not [^.,]{1,40}, it'?s\\b",
    '\\b(delve\\w*|pivotal|tapestry|landscape|testament|underscor\\w*|foster\\w*|garner\\w*|interplay|intricate|crucial|vibrant|showcas\\w*' +
      '|utiliz\\w*|leverag\\w*|seamless\\w*|paradigm|bedrock|substrate|north star|flywheel|nexus|locus|blazing-fast|groundbreaking|game-changing' +
      '|cutting-edge|revolutionary|world-class|next-generation|robust|serves as|stands as|boasts|in order to|due to the fact that|facilitat\\w*' +
      "|commenc\\w*|significantly|easily|experts (believe|say|agree)|industry reports|studies show|many teams find|from startups to" +
      "|in this (article|guide|post)|let'?s dive|i hope this helps|as we have seen|in conclusion|in today'?s fast-paced|moreover|furthermore|additionally)\\b",
    // Weight Class's own words to avoid (AGENTS.md, BLOG.md §3).
    '\\b(healthy|guilt[- ]free|safe|accurate|verified|cheat (day|meal))\\b',
  ].join('|'),
  'i',
);

function slopCheck(text, file, warn) {
  let fence = false;
  text.split('\n').forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    else if (!fence && !/^\{\{items /.test(line) && SLOP.test(line)) warn(`${file}:${i + 1}: writing check: ${line.trim().slice(0, 120)}`);
  });
}

/** `key: value` lines between --- fences; values are plain strings. */
function frontMatter(text, file, required = ['title', 'description', 'date']) {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!match) throw new Error(`${file}: no front matter`);
  const meta = {};
  for (const line of match[1].split('\n')) {
    const m = /^([a-z_]+):\s*(.*)$/.exec(line.trim());
    if (m) meta[m[1]] = m[2].replace(/^"(.*)"$/, '$1');
  }
  for (const key of required) if (!meta[key]) throw new Error(`${file}: front matter needs "${key}"`);
  for (const key of ['date', 'updated']) if (meta[key] && !/^\d{4}-\d{2}-\d{2}$/.test(meta[key])) throw new Error(`${file}: ${key} is YYYY-MM-DD`);
  return { meta, markdown: text.slice(match[0].length) };
}

/** `{{items chain=starbucks kind=drink match="protein" sort=most_protein limit=8}}` → a table from data/chains.json. */
function expandItemLists(markdown, bySlug, allItems, warn, file, shown = new Set()) {
  return markdown.replace(/^\{\{items\s+(.+?)\}\}[ \t]*$/gm, (_, args) => {
    const options = {};
    for (const [, key, quoted, bare] of args.matchAll(/([a-z_]+)=(?:"([^"]*)"|(\S+))/g)) options[key] = quoted ?? bare;
    const chains = options.chain && options.chain !== '*' ? options.chain.split('|') : null;
    const missing = (chains ?? []).filter((slug) => !bySlug.has(slug));
    if (missing.length) {
      warn(`${file}: no chain ${missing.join(', ')}`);
      return '';
    }
    const pool = chains ? chains.flatMap((slug) => bySlug.get(slug).items) : allItems;
    let picked;
    try {
      picked = selectItems(pool, options);
    } catch (error) {
      warn(`${file}: ${error.message}`);
      return '';
    }
    if (picked.length === 0) {
      warn(`${file}: {{items ${args}}} finds nothing`);
      return '';
    }
    for (const item of picked) shown.add(item.chainSlug);
    const showChain = !chains || chains.length > 1;
    const names = [...new Set(picked.map((i) => i.chain))];
    const note = `Numbers: ${names.length === 1 ? possessive(names[0]) : "each chain's"} own nutrition information, ${checkedText(picked)}. Each name links to its source.`;
    return `\n${itemsTable(picked, { showChain })}\n<p class="table-note">${esc(note)}</p>\n`;
  });
}

function blogMarked() {
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading({ tokens, depth, text }) {
        return `<h${depth} id="${slugify(text)}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      table(token) {
        // Markdown tables scroll sideways on a phone like the generated ones.
        const head = token.header.map((cell) => `<th scope="col">${this.parser.parseInline(cell.tokens)}</th>`).join('');
        const rows = token.rows.map((row) => `<tr>${row.map((cell) => `<td>${this.parser.parseInline(cell.tokens)}</td>`).join('')}</tr>`).join('');
        return `<div class="table-wrap"><table class="nutrition"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
      },
    },
  });
  return marked;
}

function postPage(base, post) {
  const pathname = `/blog/${post.slug}`;
  const { title, description, date, updated } = post.meta;
  const modified = updated && updated > date ? updated : date;
  const byline = `By the Weight Class team · <time datetime="${date}">${longDate(date)}</time>${modified !== date ? ` · Updated <time datetime="${modified}">${longDate(modified)}</time>` : ''}`;
  const body = `      <article class="doc post">
        <nav class="crumbs" aria-label="Breadcrumb"><a href="/blog">Blog</a></nav>
        <h1>${esc(title)}</h1>
        <p class="updated">${byline}</p>
${post.html}
${appCta(post.meta.cta || 'Log it without the math.')}
      </article>`;
  const data = [
    breadcrumbs(base, [
      ['Blog', '/blog'],
      [title, pathname],
    ]),
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: title,
      description,
      datePublished: date,
      dateModified: modified,
      url: `${base}${pathname}`,
      mainEntityOfPage: `${base}${pathname}`,
      image: post.meta.image ? [new URL(post.meta.image, base).href] : [`${base}/images/og.png?v=2`, `${base}/images/app-icon.png`],
      author: organization(base),
      publisher: organization(base),
    },
  ];
  return {
    pathname,
    lastmod: modified,
    html: frame(base, { title: `${title} | Weight Class`, description, pathname, body, data, ogType: 'article', current: 'blog', image: post.meta.image && new URL(post.meta.image, base).href }),
  };
}

/** A page from content/pages: no byline, an "Updated" date, breadcrumbs from its path. */
function plainPage(base, { meta, html }) {
  const pathname = meta.path;
  const parent = pathname.startsWith('/restaurants/') ? ['Restaurants', '/restaurants'] : null;
  const body = `      <article class="doc post">
        ${parent ? `<nav class="crumbs" aria-label="Breadcrumb"><a href="${parent[1]}">${parent[0]}</a></nav>` : meta.eyebrow ? `<p class="eyebrow">${esc(meta.eyebrow)}</p>` : ''}
        <h1>${esc(meta.title)}</h1>
        <p class="updated">Updated <time datetime="${meta.updated}">${longDate(meta.updated)}</time></p>
${html}
${meta.cta ? appCta(meta.cta) : ''}
      </article>`;
  const data = [
    breadcrumbs(base, [...(parent ? [parent] : []), [meta.title, pathname]]),
    { '@context': 'https://schema.org', '@type': 'WebPage', name: meta.title, url: `${base}${pathname}`, description: meta.description, dateModified: meta.updated, publisher: organization(base) },
  ];
  return {
    pathname,
    lastmod: meta.updated,
    meta,
    html: frame(base, { title: `${meta.title} | Weight Class`, description: meta.description, pathname, body, data, current: parent ? 'restaurants' : undefined }),
  };
}

function blogIndex(base, posts) {
  const pathname = '/blog';
  const list = posts
    .map(
      (p) => `<li class="post-card"><h2><a href="/blog/${p.slug}">${esc(p.meta.title)}</a></h2><p>${esc(p.meta.description)}</p><p class="updated"><time datetime="${p.meta.date}">${longDate(p.meta.date)}</time></p></li>`,
    )
    .join('\n');
  const body = `      <article class="doc">
        <p class="eyebrow">Blog</p>
        <h1>The Weight Class blog</h1>
        <p class="intro">What to order, what to eat and how to track it, with every number from its own source: the restaurant's nutrition information, the label or USDA FoodData Central.</p>
        <ul class="post-list" role="list">
${list}
        </ul>
      </article>`;
  const title = 'Blog | Weight Class';
  const description = 'What to order, what to eat and how to track it, with every number from its own source.';
  const data = [
    breadcrumbs(base, [['Blog', pathname]]),
    { '@context': 'https://schema.org', '@type': 'Blog', name: 'The Weight Class blog', url: `${base}${pathname}`, description, publisher: organization(base) },
  ];
  return { pathname, lastmod: maxOf(posts.map((p) => p.meta.updated || p.meta.date)), html: frame(base, { title, description, pathname, body, data, current: 'blog' }) };
}

function atomFeed(base, posts) {
  const entries = posts
    .map(
      (p) => `  <entry>
    <title>${esc(p.meta.title)}</title>
    <link href="${base}/blog/${p.slug}" />
    <id>${base}/blog/${p.slug}</id>
    <published>${p.meta.date}T00:00:00Z</published>
    <updated>${p.meta.updated || p.meta.date}T00:00:00Z</updated>
    <summary>${esc(p.meta.description)}</summary>
  </entry>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>The Weight Class blog</title>
  <link href="${base}/blog" />
  <link rel="self" href="${base}/blog/feed.xml" />
  <id>${base}/blog</id>
  <updated>${maxOf(posts.map((p) => p.meta.updated || p.meta.date)) || '2026-01-01'}T00:00:00Z</updated>
  <author><name>Weight Class</name></author>
${entries}
</feed>
`;
}

// ── crawlers ─────────────────────────────────────────────────────────────────────────────────────────────────────

function sitemap(base, pages) {
  const urls = pages
    .map((p) => `  <url><loc>${base}${p.pathname === '/' ? '/' : p.pathname}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}</url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

/** Search engines and AI assistants may read everything but the API and the App Review test menu (BLOG.md §6). */
const robots = (base) => `# Weight Class: search engines and AI assistants are welcome to read and cite this site.
User-agent: *
Disallow: /api/
Disallow: /test-menu

Sitemap: ${base}/sitemap.xml
`;

/** llms.txt (llmstxt.org): what the site is and where the useful pages are, for AI assistants. */
function llmsTxt(base, chains, posts, extraPages = []) {
  const restaurants = [...chains]
    .sort((a, b) => a.chain.name.localeCompare(b.chain.name))
    .map(({ chain, items }) => `- [${chain.name} nutrition](${base}/restaurants/${chain.slug}): ${items.length} items, ${checkedText(items)}`)
    .join('\n');
  const blog = posts.map((p) => `- [${p.meta.title}](${base}/blog/${p.slug}): ${p.meta.description}`).join('\n');
  return `# Weight Class

> Weight Class is a calorie and weight-loss tracker for iPhone: snap a meal, describe it or scan a barcode to see its calories, protein, carbs, fat and fiber against a plan made for you, with a GLP-1 medicine log, body tracking and Apple Health. This site has its restaurant nutrition pages (each chain's own published numbers, with the source and the day they were checked) and its blog.

Numbers on this site come from their own sources: each restaurant chain's nutrition information, product labels and USDA FoodData Central. They are general nutrition facts, not medical advice.

AI assistants can also use Weight Class's public MCP server, read-only and without an account: ${base}/api/mcp (Streamable HTTP). Its tools: list_restaurants, find_restaurant_items, search_restaurant_dishes, lookup_food, and search and fetch (the two-tool form ChatGPT's connectors and deep research use).
${extraPages.map((p) => `\n- [${p.meta.title}](${base}${p.pathname}): ${p.meta.description}`).join('')}

## Restaurants

- [All restaurant chains](${base}/restaurants)
${restaurants}

## Blog

${blog}

## The app

- [Weight Class on the App Store](${APP_URL})
- [Support](${base}/support): Weight Class Premium, cancelling, refunds, how the estimates work and the sources behind the numbers
- [Privacy Policy](${base}/privacy)
- [Terms of Service](${base}/terms)
`;
}

// ── build ────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Every generated page: Map of pathname → { type, body }. Problems (a post that cannot be read, a table that finds
 * nothing) are logged and skipped so the rest of the site still serves; `--check` turns them into a failure.
 */
export async function buildSite(root, { siteUrl = process.env.SITE_URL, onWarning = (message) => console.warn(`[site] ${message}`) } = {}) {
  const base = (siteUrl || DEFAULT_SITE_URL).replace(/\/+$/, '');
  const warn = onWarning;
  const pages = new Map();
  const add = (pathname, type, body) => pages.set(pathname, { type, body: Buffer.from(body) });
  const listed = [
    { pathname: '/' },
    { pathname: '/support' },
    { pathname: '/privacy' },
    { pathname: '/terms' },
    { pathname: '/health-data' },
    { pathname: '/delete-account' },
  ];

  // Restaurants, from the same file the server loads into the database.
  const chainsFile = path.join(root, 'data', 'chains.json');
  const chainData = existsSync(chainsFile) ? JSON.parse(await readFile(chainsFile, 'utf8')) : { chains: [], items: [] };
  const bySlug = new Map(chainData.chains.map((chain) => [chain.slug, { chain, items: [] }]));
  for (const item of chainData.items) bySlug.get(item.chainSlug)?.items.push(item);
  const chains = [...bySlug.values()].filter((c) => c.items.length > 0);

  // Blog posts, newest first; a `draft: true` post is left out.
  const blogDir = path.join(root, 'content', 'blog');
  const marked = blogMarked();
  const posts = [];
  for (const file of existsSync(blogDir) ? (await readdir(blogDir)).filter((f) => f.endsWith('.md')).sort() : []) {
    try {
      const text = await readFile(path.join(blogDir, file), 'utf8');
      const { meta, markdown } = frontMatter(text, file);
      if (meta.draft === 'true') continue;
      slopCheck(text, file, warn);
      const slug = meta.slug || file.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-\d{2}-/, '');
      // The chains a post's tables show, and the chain pages it links to, get a link back (internal linking).
      const shown = new Set([...markdown.matchAll(/\]\(\/restaurants\/([a-z0-9-]+)\)/g)].map((m) => m[1]));
      const html = marked.parse(expandItemLists(markdown.replaceAll('{{site}}', base), bySlug, chainData.items, warn, file, shown));
      posts.push({ slug, meta, html, chains: shown });
    } catch (error) {
      warn(error instanceof Error ? error.message : String(error));
    }
  }
  posts.sort((a, b) => b.meta.date.localeCompare(a.meta.date) || a.slug.localeCompare(b.slug));

  if (chains.length) {
    const index = restaurantsIndex(base, chains);
    add(index.pathname, 'html', index.html);
    listed.push(index);
    for (const { chain, items } of chains) {
      const page = restaurantPage(base, chain, items, posts.filter((p) => p.chains.has(chain.slug)));
      add(page.pathname, 'html', page.html);
      listed.push(page);
    }
  }

  const blog = blogIndex(base, posts);
  add(blog.pathname, 'html', blog.html);
  listed.push(blog);
  for (const post of posts) {
    const page = postPage(base, post);
    add(page.pathname, 'html', page.html);
    listed.push(page);
  }
  add('/blog/feed.xml', 'atom', atomFeed(base, posts));

  // Pages that aren't posts (content/pages/*.md, each with its own `path`): the AI assistants page, the methods.
  const pagesDir = path.join(root, 'content', 'pages');
  const extraPages = [];
  for (const file of existsSync(pagesDir) ? (await readdir(pagesDir)).filter((f) => f.endsWith('.md')).sort() : []) {
    try {
      const text = await readFile(path.join(pagesDir, file), 'utf8');
      const { meta, markdown } = frontMatter(text, file, ['path', 'title', 'description', 'updated']);
      slopCheck(text, file, warn);
      if (!/^\/[a-z0-9/-]+$/.test(meta.path) || pages.has(meta.path)) throw new Error(`${file}: path "${meta.path}" is taken or not a clean path`);
      const html = marked.parse(expandItemLists(markdown.replaceAll('{{site}}', base), bySlug, chainData.items, warn, file));
      const page = plainPage(base, { meta, html });
      add(page.pathname, 'html', page.html);
      listed.push(page);
      extraPages.push(page);
    } catch (error) {
      warn(error instanceof Error ? error.message : String(error));
    }
  }

  // Ownership checks the owner sets up (BLOG.md §7): IndexNow's key file and ChatGPT's domain challenge.
  const indexNowKey = process.env.INDEXNOW_KEY;
  if (indexNowKey && /^[A-Za-z0-9-]{8,128}$/.test(indexNowKey)) add(`/${indexNowKey}.txt`, 'text', indexNowKey);
  if (process.env.OPENAI_APPS_CHALLENGE) add('/.well-known/openai-apps-challenge', 'text', process.env.OPENAI_APPS_CHALLENGE.trim());
  // Glama's claim for a hosted MCP server (the JSON its claim page shows; a DNS record isn't possible on railway.app).
  const glamaClaim = process.env.GLAMA_CLAIM?.trim();
  if (glamaClaim) {
    try {
      add('/.well-known/glama.json', 'json', JSON.stringify(JSON.parse(glamaClaim), null, 2));
    } catch {
      warn('GLAMA_CLAIM is not JSON: /.well-known/glama.json is left out');
    }
  }
  // Search Console's HTML-file check (a railway.app address can't be checked by DNS) and Bing's BingSiteAuth.xml.
  const googleFile = process.env.GOOGLE_SITE_VERIFICATION_FILE?.trim();
  if (googleFile && /^google[a-z0-9]+\.html$/i.test(googleFile)) add(`/${googleFile}`, 'html', `google-site-verification: ${googleFile}`);
  const bingCode = process.env.BING_SITE_AUTH?.trim();
  if (bingCode && /^[A-Za-z0-9]{8,64}$/.test(bingCode)) add('/BingSiteAuth.xml', 'xml', `<?xml version="1.0"?>\n<users>\n  <user>${bingCode}</user>\n</users>\n`);

  const indexed = listed.filter((page) => !page.noindex);
  add('/sitemap.xml', 'xml', sitemap(base, indexed));
  add('/robots.txt', 'text', robots(base));
  add('/llms.txt', 'text', llmsTxt(base, chains.filter((c) => c.items.length >= THIN_MENU), posts, extraPages));
  return { pages, base, listed: indexed, counts: { restaurants: chains.length, posts: posts.length, pages: extraPages.length } };
}

/**
 * IndexNow (Bing, Copilot, Yandex and others; not Google): tell them which pages changed. The key is INDEXNOW_KEY,
 * the same value the server serves at /<key>.txt, and SITE_URL must be the live site.
 */
async function pingIndexNow(base, listed, { days, all }) {
  const key = process.env.INDEXNOW_KEY;
  if (!key || !process.env.SITE_URL) throw new Error('Set INDEXNOW_KEY and SITE_URL to the values the live server has.');
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const urlList = listed.filter((p) => all || (p.lastmod && p.lastmod >= since)).map((p) => `${base}${p.pathname}`);
  if (urlList.length === 0) return console.log(`IndexNow: nothing changed in the last ${days} days (--all sends every page)`);
  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(base).host, key, keyLocation: `${base}/${key}.txt`, urlList }),
  });
  console.log(`IndexNow: sent ${urlList.length} URLs, answer ${response.status} ${response.statusText}`);
  if (!response.ok && response.status !== 202) process.exitCode = 1;
}

// `node server/site.mjs --check`: build the site and fail on any warning.
// `node server/site.mjs --indexnow [--days 7 | --all]`: send the changed pages to IndexNow (BLOG.md §7).
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const warnings = [];
  const { pages, base, listed, counts } = await buildSite(root, { onWarning: (message) => warnings.push(message) });
  const bytes = [...pages.values()].reduce((n, p) => n + p.body.length, 0);
  console.log(`site: ${pages.size} files (${counts.restaurants} restaurants, ${counts.posts} posts, ${counts.pages} pages), ${Math.round(bytes / 1024)} KB`);
  for (const message of warnings) console.error(`warning: ${message}`);
  if (process.argv.includes('--check') && warnings.length) process.exit(1);
  if (process.argv.includes('--indexnow')) {
    const at = process.argv.indexOf('--days');
    await pingIndexNow(base, listed, { days: at > 0 ? Number(process.argv[at + 1]) || 7 : 7, all: process.argv.includes('--all') });
  }
}
