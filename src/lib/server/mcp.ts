import { CLIENT_INFO_META_KEY, createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { and, asc, count, eq, sql } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '@/db';
import { chainItems, chains, foods, type ChainItemRow } from '@/db/schema';
import { CHAIN_ITEM_KINDS } from '@/shared/chains';

import { searchChainItems } from './chain-match';
import { toFoodSummary } from './dto';
import { rankFoods } from './foods';
import { HttpError } from './http';
import { clientIp, rateLimit } from './rate-limit';

/**
 * Weight Class in AI assistants (AI-ASSISTANTS.md): a public, read-only MCP server at `/api/mcp`. It answers from
 * the same data the app uses: 100 US chains' own published nutrition numbers (What to order's table, each item with
 * its source page and the day it was checked) and the USDA food database. No account, no personal data, no AI.
 * Streamable HTTP, stateless: the 2026-07-28 protocol, and 2025-era clients through the SDK's stateless fallback.
 * Every request gets a new server, so nothing is shared between callers.
 *
 * Directory rules (AI-ASSISTANTS.md §4): descriptions say what a tool does and never steer the assistant or promote
 * the app; results carry the chain's source, and a link to the chain's page on our site for the whole menu.
 */

/** The site's address (server/site.mjs), for links to the restaurant pages and the icon. */
const SITE_URL = (process.env.SITE_URL || 'https://api-production-174d.up.railway.app').replace(/\/+$/, '');
const MAX_RESULTS = 25;
/** Dishes a name search looks through before the calorie and protein limits pick from them. */
const SEARCH_POOL = 300;

/** One line per call in the server log, to count use: the tool and how many results, never what was asked. */
const log = (tool: string, results: number) => console.log(`[mcp] ${tool}: ${results} result${results === 1 ? '' : 's'}`);

const INSTRUCTIONS = [
  'Nutrition numbers from published sources, not estimates:',
  "- restaurant items: each US chain's own nutrition information (chains with 20 or more locations must make it",
  '  available), for the standard recipe, with the page the numbers come from and the day they were checked;',
  '- foods: USDA FoodData Central (FNDDS), per 100 g and per household measure.',
  'They are general nutrition facts, not medical advice.',
].join('\n');

/** The numbers of a chain item, rounded the way its guide prints them. */
function itemOut(item: ChainItemRow) {
  const n = item.nutrients;
  return {
    restaurant: item.chain,
    name: item.name,
    section: item.section,
    kind: item.kind,
    serving: item.serving,
    calories: item.calories,
    protein_g: n.protein ?? null,
    carbs_g: n.carbs ?? null,
    fat_g: n.fat ?? null,
    fiber_g: n.fiber ?? null,
    sugars_g: n.sugars ?? null,
    sodium_mg: n.sodium ?? null,
    source_url: item.sourceUrl,
    checked_on: item.checkedOn,
  };
}
type ItemOut = ReturnType<typeof itemOut>;

/** Under this much protein a high ratio means little (black coffee: 5 calories, 1 g), so those items rank after the rest. */
const MEANINGFUL_PROTEIN_G = 10;
const hasProtein = (i: ItemOut) => Number((i.protein_g ?? 0) >= MEANINGFUL_PROTEIN_G);
const perCalorie = (i: ItemOut) => (i.protein_g ?? 0) / Math.max(i.calories, 1);

const SORTS = {
  protein_per_calorie: (a: ItemOut, b: ItemOut) =>
    hasProtein(b) - hasProtein(a) || perCalorie(b) - perCalorie(a) || (b.protein_g ?? 0) - (a.protein_g ?? 0),
  most_protein: (a: ItemOut, b: ItemOut) => (b.protein_g ?? 0) - (a.protein_g ?? 0),
  fewest_calories: (a: ItemOut, b: ItemOut) => a.calories - b.calories,
} as const;
type Sort = keyof typeof SORTS;

const filters = {
  max_calories: z.number().int().min(0).max(5000).optional().describe('Only items with at most this many calories.'),
  min_protein_g: z.number().min(0).max(300).optional().describe('Only items with at least this many grams of protein.'),
  kind: z.enum([...CHAIN_ITEM_KINDS, 'any']).optional().describe('main (a meal), side, drink, dessert or extra; any by default.'),
  sort: z
    .enum(['protein_per_calorie', 'most_protein', 'fewest_calories'])
    .optional()
    .describe(`protein_per_calorie by default: items with ${MEANINGFUL_PROTEIN_G} g of protein or more first, then the rest.`),
  limit: z.number().int().min(1).max(MAX_RESULTS).optional().describe(`How many items to return (10 by default, at most ${MAX_RESULTS}).`),
};
type Filters = { max_calories?: number; min_protein_g?: number; kind?: string; sort?: Sort; limit?: number };

/** Output schemas (declared so clients can check results; OpenAI's MCP guide asks for them). */
const num = z.number().nullable();
const itemSchema = z.object({
  restaurant: z.string(),
  name: z.string(),
  section: z.string(),
  kind: z.string(),
  serving: z.string(),
  calories: z.number(),
  protein_g: num,
  carbs_g: num,
  fat_g: num,
  fiber_g: num,
  sugars_g: num,
  sodium_mg: num,
  source_url: z.string(),
  checked_on: z.string(),
});
const amountsSchema = z.object({ grams: z.number(), calories: z.number(), protein_g: num, carbs_g: num, fat_g: num, fiber_g: num });

/** The items within the limits, sorted (`by: null` keeps the order they came in, e.g. closest name first). */
function pick(items: readonly ChainItemRow[], f: Filters, by: Sort | null) {
  const out = items
    .map(itemOut)
    .filter((i) => (f.max_calories === undefined || i.calories <= f.max_calories) && (f.min_protein_g === undefined || (i.protein_g ?? 0) >= f.min_protein_g))
    .filter((i) => !f.kind || f.kind === 'any' || i.kind === f.kind);
  const sort = f.sort ?? by;
  if (sort) out.sort(SORTS[sort]);
  return { total: out.length, items: out.slice(0, f.limit ?? 10) };
}

/** One line per item, for assistants that only read text. */
function itemLine(i: ItemOut) {
  const macros = [i.protein_g !== null && `${i.protein_g} g protein`, i.carbs_g !== null && `${i.carbs_g} g carbs`, i.fat_g !== null && `${i.fat_g} g fat`]
    .filter(Boolean)
    .join(', ');
  return `- ${i.restaurant}: ${i.name}${i.serving ? ` (${i.serving})` : ''}: ${i.calories} cal${macros ? `, ${macros}` : ''}. Source: ${i.source_url} (checked ${i.checked_on})`;
}

function reply(text: string, structured: Record<string, unknown>) {
  return { content: [{ type: 'text' as const, text }], structuredContent: structured };
}

async function findChain(name: string) {
  const term = name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 60);
  if (!term) return null;
  const all = await db.select().from(chains).orderBy(sql`${chains.rank} asc nulls last`);
  const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const exact = all.find((c) => key(c.slug) === term || key(c.name) === term);
  // "chipotle" for Chipotle Mexican Grill, "chick-fil-a nuggets" for Chick-fil-A; not one or two letters.
  return exact ?? (term.length >= 3 ? all.find((c) => key(c.name).includes(term) || term.includes(key(c.name))) : undefined) ?? null;
}

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

/**
 * `search` and `fetch`: the two read-only tools ChatGPT's read-only connectors, deep research and Microsoft 365
 * Copilot's federated connectors look for (AI-ASSISTANTS.md §2), over the same data as the other tools. Ids are
 * `chain:<slug>`, `item:<uuid>` and `food:<FoodData Central id>`; every result has a page to cite.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fdcUrl = (id: number) => `https://fdc.nal.usda.gov/food-details/${id}/nutrients`;
const chainUrl = (slug: string) => `${SITE_URL}/restaurants/${slug}`;

function itemTitle(i: ChainItemRow) {
  return `${i.chain}: ${i.name} (${i.serving}), ${i.calories} calories, ${i.nutrients.protein ?? 0} g protein`;
}

/** Chains named in a query: "chick-fil-a grilled nuggets" names Chick-fil-A. */
async function chainsIn(query: string) {
  const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const term = key(query);
  if (term.length < 3) return [];
  const all = await db.select().from(chains).orderBy(sql`${chains.rank} asc nulls last`);
  return all.filter((c) => term.includes(key(c.name)) || term.includes(key(c.slug)) || (term.length >= 4 && key(c.name).startsWith(term)));
}

async function searchResults(query: string) {
  const [named, dishes, ranked] = await Promise.all([chainsIn(query), searchChainItems(query, 40), rankFoods(query, 5)]);
  return [
    ...named.slice(0, 3).map((c) => ({ id: `chain:${c.slug}`, title: `${c.name} nutrition: the whole menu, sorted by protein per calorie`, url: chainUrl(c.slug) })),
    ...dishes.slice(0, 10).map((i) => ({ id: `item:${i.id}`, title: itemTitle(i), url: chainUrl(i.chainSlug) })),
    ...ranked.map(({ food }) => ({
      id: `food:${food.id}`,
      title: `${food.description} (USDA): ${Math.round(food.nutrients.calories ?? 0)} calories per 100 g`,
      url: fdcUrl(food.id),
    })),
  ];
}

async function fetchRecord(id: string) {
  const [kind, key = ''] = id.split(/:(.*)/s);
  if (kind === 'item' && UUID.test(key)) {
    const [i] = await db.select().from(chainItems).where(and(eq(chainItems.id, key), eq(chainItems.status, 'live')));
    if (!i) return null;
    const out = itemOut(i);
    const text = [
      `${i.chain}, ${i.name} (${i.serving}): ${i.calories} calories, ${out.protein_g ?? '?'} g protein, ${out.carbs_g ?? '?'} g carbs, ${out.fat_g ?? '?'} g fat, ${out.fiber_g ?? '?'} g fiber, ${out.sugars_g ?? '?'} g sugars, ${out.sodium_mg ?? '?'} mg sodium.`,
      `Menu section: ${i.section}. These are ${i.chain}'s own published numbers for its standard recipe (${i.sourceUrl}), checked ${i.checkedOn}.`,
    ].join('\n');
    return { id, title: itemTitle(i), text, url: chainUrl(i.chainSlug), metadata: out };
  }
  if (kind === 'chain') {
    const [c] = await db.select().from(chains).where(eq(chains.slug, key));
    if (!c) return null;
    const rows = await db.select().from(chainItems).where(and(eq(chainItems.chainSlug, c.slug), eq(chainItems.status, 'live')));
    const { total, items } = pick(rows, { kind: 'main', min_protein_g: 15, limit: 15 }, 'protein_per_calorie');
    const text = [
      `${c.name}: ${rows.length} items with ${c.name}'s own published nutrition numbers${c.guideUrl ? ` (${c.guideUrl})` : ''}.`,
      `Meals with 15 g of protein or more, most protein per calorie first (${items.length} of ${total}):`,
      ...items.map(itemLine),
    ].join('\n');
    return { id, title: `${c.name} nutrition`, text, url: chainUrl(c.slug), metadata: { restaurant: c.name, items: rows.length, guide_url: c.guideUrl } };
  }
  if (kind === 'food' && /^\d{1,9}$/.test(key)) {
    const [food] = await db.select().from(foods).where(eq(foods.id, Number(key)));
    if (!food) return null;
    const s = toFoodSummary(food);
    const p = s.per100g;
    const portions = s.portions.slice(0, 6).map(([label, g]) => `${label} (${g} g): ${Math.round((p.calories * g) / 100)} calories`);
    const text = [
      `${s.description}, per 100 g: ${p.calories} calories, ${p.proteinG} g protein, ${p.carbsG} g carbs, ${p.fatG} g fat${p.fiberG === null ? '' : `, ${p.fiberG} g fiber`}.`,
      ...(portions.length ? [`Portions: ${portions.join('; ')}.`] : []),
      'Source: USDA FoodData Central (FNDDS), public domain.',
    ].join('\n');
    return { id, title: `${s.description} (USDA)`, text, url: fdcUrl(food.id), metadata: { category: s.category, per_100g: p } };
  }
  return null;
}

function buildServer() {
  const server = new McpServer(
    {
      name: 'weight-class',
      title: 'Weight Class',
      version: '1.0.0',
      websiteUrl: `${SITE_URL}/restaurants`,
      icons: [{ src: `${SITE_URL}/images/app-icon.png`, mimeType: 'image/png', sizes: ['1024x1024'] }],
    },
    { instructions: INSTRUCTIONS },
  );

  server.registerTool(
    'list_restaurants',
    {
      title: 'List restaurants',
      description:
        "The US restaurant chains Weight Class has menus for, with how many items each and the guide they come from. Each chain's numbers are its own published nutrition information.",
      inputSchema: z.object({ query: z.string().max(60).optional().describe('Part of a chain name, e.g. "chick" or "starbucks". Leave out to list all.') }),
      outputSchema: z.object({
        restaurants: z.array(
          z.object({ name: z.string(), slug: z.string(), items: z.number(), checked_on: z.string(), guide_url: z.string().nullable(), page_url: z.string() }),
        ),
      }),
      annotations: { title: 'List restaurants', ...READ_ONLY },
    },
    async ({ query }) => {
      const term = (query ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const rows = await db
        .select({ slug: chains.slug, name: chains.name, guideUrl: chains.guideUrl, items: count(chainItems.id), checkedOn: sql<string>`min(${chainItems.checkedOn})::text` })
        .from(chains)
        .innerJoin(chainItems, and(eq(chainItems.chainSlug, chains.slug), eq(chainItems.status, 'live')))
        .where(term ? sql`regexp_replace(lower(${chains.name}), '[^a-z0-9]', '', 'g') like ${`%${term}%`}` : undefined)
        .groupBy(chains.slug, chains.name, chains.guideUrl, chains.rank)
        .orderBy(sql`${chains.rank} asc nulls last`, asc(chains.name));
      const list = rows.map((r) => ({ name: r.name, slug: r.slug, items: Number(r.items), checked_on: r.checkedOn, guide_url: r.guideUrl, page_url: `${SITE_URL}/restaurants/${r.slug}` }));
      const text = list.length
        ? `${list.length} restaurant${list.length === 1 ? '' : 's'}:\n${list.map((r) => `- ${r.name} (${r.items} items)`).join('\n')}`
        : 'No restaurant by that name. Try a shorter part of the name, or leave the query out to list every chain.';
      log('list_restaurants', list.length);
      return reply(text, { restaurants: list });
    },
  );

  server.registerTool(
    'find_restaurant_items',
    {
      title: 'Find items at a restaurant',
      description:
        "Items on one chain's menu with its own published calories, protein, carbs, fat, fiber, sugars and sodium, filtered and sorted. Use it for questions like \"high-protein orders at Chipotle under 600 calories\" or \"Starbucks drinks under 150 calories\".",
      inputSchema: z.object({ restaurant: z.string().min(1).max(60).describe('The chain, e.g. "Chick-fil-A" or "starbucks".'), ...filters }),
      outputSchema: z.object({
        restaurant: z.string().nullable(),
        guide_url: z.string().nullable().optional(),
        page_url: z.string().optional(),
        total: z.number(),
        items: z.array(itemSchema),
      }),
      annotations: { title: 'Find items at a restaurant', ...READ_ONLY },
    },
    async ({ restaurant, ...f }) => {
      const chain = await findChain(restaurant);
      if (!chain) {
        log('find_restaurant_items', 0);
        return reply(`Weight Class doesn't have that restaurant's menu yet. Call list_restaurants to see the chains it has.`, { restaurant: null, total: 0, items: [] });
      }
      const rows = await db.select().from(chainItems).where(and(eq(chainItems.chainSlug, chain.slug), eq(chainItems.status, 'live')));
      const { total, items } = pick(rows, f as Filters, 'protein_per_calorie');
      const pageUrl = `${SITE_URL}/restaurants/${chain.slug}`;
      const text = items.length
        ? `${chain.name}: ${total} item${total === 1 ? '' : 's'} match; ${items.length} shown.\n${items.map(itemLine).join('\n')}\nNumbers: the chain's own nutrition information, for its standard recipes. The whole menu: ${pageUrl}`
        : `No ${chain.name} item matches those limits. The whole menu: ${pageUrl}`;
      log('find_restaurant_items', items.length);
      return reply(text, { restaurant: chain.name, guide_url: chain.guideUrl, page_url: pageUrl, total, items });
    },
  );

  server.registerTool(
    'search_restaurant_dishes',
    {
      title: 'Search dishes across restaurants',
      description:
        'Find a dish by name across the restaurant chains, e.g. "protein latte", "grilled chicken sandwich" or "burrito bowl", with each chain\'s own published numbers, closest names first. Optional limits on calories and protein, and a sort.',
      inputSchema: z.object({ query: z.string().min(2).max(80).describe('The dish, optionally with the chain: "big mac", "chipotle chicken bowl".'), ...filters }),
      outputSchema: z.object({ query: z.string(), total: z.number(), items: z.array(itemSchema) }),
      annotations: { title: 'Search dishes across restaurants', ...READ_ONLY },
    },
    async ({ query, ...f }) => {
      const found = await searchChainItems(query, SEARCH_POOL);
      const { total, items } = pick(found, f as Filters, null);
      const text = items.length
        ? `${total} dish${total === 1 ? '' : 'es'} match "${query}"; ${items.length} shown.\n${items.map(itemLine).join('\n')}`
        : `No chain dish matches "${query}". Try a shorter name, or find_restaurant_items for one chain.`;
      log('search_restaurant_dishes', items.length);
      return reply(text, { query, total, items });
    },
  );

  server.registerTool(
    'lookup_food',
    {
      title: 'Look up a food',
      description:
        'Calories, protein, carbs, fat and fiber of everyday foods from USDA FoodData Central (FNDDS): per 100 g, per household measure (1 cup, 1 large egg…), and for a weight you give.',
      inputSchema: z.object({
        query: z.string().min(2).max(80).describe('The food in plain words: "greek yogurt plain nonfat", "banana", "chicken breast rotisserie".'),
        grams: z.number().min(1).max(5000).optional().describe('Also give the numbers for this many grams.'),
        limit: z.number().int().min(1).max(10).optional().describe('How many foods to return (5 by default).'),
      }),
      outputSchema: z.object({
        query: z.string(),
        source: z.string(),
        foods: z.array(
          z.object({
            name: z.string(),
            category: z.string().nullable(),
            per_100g: amountsSchema,
            portions: z.array(amountsSchema.extend({ portion: z.string() })),
            for_grams: amountsSchema.optional(),
          }),
        ),
      }),
      annotations: { title: 'Look up a food', ...READ_ONLY },
    },
    async ({ query, grams, limit }) => {
      const ranked = await rankFoods(query, limit ?? 5);
      const foods = ranked.map(({ food }) => {
        const s = toFoodSummary(food);
        const per = (g: number) => {
          const k = g / 100;
          const r = (v: number | null) => (v === null ? null : Math.round(v * k * 10) / 10);
          return { grams: g, calories: Math.round(s.per100g.calories * k), protein_g: r(s.per100g.proteinG), carbs_g: r(s.per100g.carbsG), fat_g: r(s.per100g.fatG), fiber_g: r(s.per100g.fiberG) };
        };
        return {
          name: s.description,
          category: s.category,
          per_100g: per(100),
          portions: s.portions.slice(0, 6).map(([label, g]) => ({ portion: label, ...per(g) })),
          ...(grams ? { for_grams: per(grams) } : {}),
        };
      });
      const text = foods.length
        ? foods
            .map((f) => {
              const p = grams ? f.for_grams! : f.per_100g;
              return `- ${f.name}: ${p.calories} cal, ${p.protein_g} g protein, ${p.carbs_g} g carbs, ${p.fat_g} g fat per ${p.grams} g`;
            })
            .join('\n') + '\nSource: USDA FoodData Central (FNDDS), public domain.'
        : `No USDA food matches "${query}". Try fewer or plainer words.`;
      log('lookup_food', foods.length);
      return reply(text, { query, source: 'USDA FoodData Central (FNDDS)', foods });
    },
  );

  server.registerTool(
    'search',
    {
      title: 'Search Weight Class',
      description:
        "Search restaurant menu items at 100 US chains (each chain's own published numbers), the chains themselves and USDA foods. Returns results with an id, a title and a page; pass an id to fetch for the full numbers.",
      inputSchema: z.object({ query: z.string().min(1).max(100).describe('A dish, a chain or a food: "chick-fil-a grilled nuggets", "protein latte", "greek yogurt".') }),
      outputSchema: z.object({ results: z.array(z.object({ id: z.string(), title: z.string(), url: z.string() })) }),
      annotations: { title: 'Search Weight Class', ...READ_ONLY },
    },
    async ({ query }) => {
      const results = await searchResults(query);
      log('search', results.length);
      return { content: [{ type: 'text' as const, text: JSON.stringify({ results }) }], structuredContent: { results } };
    },
  );

  server.registerTool(
    'fetch',
    {
      title: 'Fetch a Weight Class record',
      description: 'The full nutrition numbers and source of one result from search: a restaurant item, a chain (its top meals by protein per calorie) or a USDA food.',
      inputSchema: z.object({ id: z.string().min(3).max(80).describe('An id from search, e.g. "item:…", "chain:chick-fil-a" or "food:2705383".') }),
      outputSchema: z.object({
        id: z.string(),
        title: z.string(),
        text: z.string(),
        url: z.string(),
        metadata: z.record(z.string(), z.unknown()).nullable().optional(),
      }),
      annotations: { title: 'Fetch a Weight Class record', ...READ_ONLY },
    },
    async ({ id }) => {
      const record = await fetchRecord(id.trim());
      log('fetch', record ? 1 : 0);
      if (!record) {
        return { content: [{ type: 'text' as const, text: `No Weight Class record has the id "${id}". Use an id that search returned.` }], isError: true };
      }
      return { content: [{ type: 'text' as const, text: JSON.stringify(record) }], structuredContent: record };
    },
  );

  return server;
}

/** CORS for browser-based MCP clients (the MCP Inspector): the tools read public data and use no cookies. */
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, MCP-Protocol-Version',
};

function withCors(response: Response) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

const rpcError = (status: number, code: number, message: string) => withCors(Response.json({ jsonrpc: '2.0', error: { code, message }, id: null }, { status }));

export const mcpEnabled = () => process.env.MCP_SERVER !== 'false';

/** Tool inputs are a few words: anything bigger is not for us. */
const MAX_BODY_BYTES = 64 * 1024;

/** One handler for the process; it makes a new server for every request (stateless) and answers in JSON. */
const handler = createMcpHandler(() => buildServer(), {
  responseMode: 'json',
  maxRequestBodySize: MAX_BODY_BYTES,
  onerror: (error) => console.warn(`[mcp] ${error.name}: ${error.message.slice(0, 200)}`),
});

const clientName = (name: unknown) => (typeof name === 'string' && name.replace(/[^\w .@/-]/g, '').slice(0, 40)) || 'unnamed';

/**
 * Which assistants connect (Claude, ChatGPT…): the name the client gives itself when it starts (`initialize` for
 * 2025-era clients, `server/discover` for 2026-07-28 ones), nothing else.
 */
function logClient(body: unknown) {
  for (const message of [body].flat() as { method?: unknown; params?: { clientInfo?: { name?: unknown }; _meta?: Record<string, { name?: unknown } | undefined> } }[]) {
    if (message?.method === 'initialize') console.log(`[mcp] initialize: ${clientName(message.params?.clientInfo?.name)}`);
    else if (message?.method === 'server/discover') console.log(`[mcp] discover: ${clientName(message.params?._meta?.[CLIENT_INFO_META_KEY]?.name)}`);
  }
}

/** `/api/mcp`: JSON-RPC over Streamable HTTP. POST carries the calls; GET and DELETE get the SDK's own answers. */
export async function mcpResponse(request: Request): Promise<Response> {
  if (!mcpEnabled()) return withCors(Response.json({ error: 'Not found' }, { status: 404 }));
  try {
    rateLimit(`mcp:${clientIp(request)}`, 600, 60 * 60 * 1000);
  } catch (error) {
    if (error instanceof HttpError) return rpcError(429, -32000, error.message);
    throw error;
  }
  if (request.method !== 'POST') return withCors(await handler.fetch(request));

  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return rpcError(413, -32000, 'Request too large.');
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return rpcError(413, -32000, 'Request too large.');
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return rpcError(400, -32700, 'Parse error: Invalid JSON');
  }
  logClient(body);
  return withCors(await handler.fetch(request, { parsedBody: body }));
}

export const mcpPreflight = () => withCors(new Response(null, { status: 204 }));
