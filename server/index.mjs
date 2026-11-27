// Production server (Railway). Serves:
//   /api/*               the Expo Router API routes, exported by `npm run build:server` into dist/server
//   /, /privacy, /terms  the landing page and legal pages from legal/
//   /blog, /restaurants  the blog and the restaurant pages, with sitemap.xml, robots.txt and llms.txt (site.mjs)
//   /videos/*.mp4        videos from legal/videos (the plugin review walkthrough), with byte ranges
// and brings the database schema up to date (drizzle/ migrations) before it starts listening.
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

import { loadChainItems } from './chains.mjs';
import { loadFoodPrices } from './food-prices.mjs';
import { loadFoods } from './foods.mjs';
import { buildSite } from './site.mjs';

// expo-server's ESM build uses extensionless imports that Node cannot load; its CommonJS build works.
const { createRequestHandler } = createRequire(import.meta.url)('expo-server/adapter/http');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const legalDir = path.join(root, 'legal');
const port = Number(process.env.PORT) || 3000;

async function runMigrations() {
  if (!process.env.DATABASE_URL) {
    console.warn('[server] DATABASE_URL is not set, skipping migrations');
    return;
  }
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
  try {
    await migrate(drizzle(pool), { migrationsFolder: path.join(root, 'drizzle') });
    console.log('[server] database schema is up to date');
    // The food database (USDA FNDDS) for meal analysis; a failure only turns matching off.
    try {
      const foods = await loadFoods(pool);
      console.log(`[server] foods ${foods.loaded ? 'loaded' : 'up to date'}: ${foods.count} (${foods.version})`);
    } catch (error) {
      console.error('[server] could not load the food database', error);
    }
    // Plan tomorrow's meal costs (data/food-prices.json, after the foods); a failure keeps the prices loaded before.
    try {
      const prices = await loadFoodPrices(pool);
      if (prices.version) {
        console.log(`[server] food prices ${prices.loaded ? 'loaded' : 'up to date'}: ${prices.count} (${prices.version})`);
      }
    } catch (error) {
      console.error('[server] could not load the food prices', error);
    }
    // What to order's chain menus (data/chains.json); a failure keeps the menus loaded before.
    try {
      const chains = await loadChainItems(pool);
      if (chains.version) {
        console.log(`[server] chain menus ${chains.loaded ? 'loaded' : 'up to date'}: ${chains.count} (${chains.version})`);
      }
    } catch (error) {
      console.error('[server] could not load the chain menus', error);
    }
  } finally {
    await pool.end();
  }
}

const CONTENT_TYPES = {
  html: 'text/html; charset=utf-8',
  xml: 'application/xml; charset=utf-8',
  json: 'application/json; charset=utf-8',
  atom: 'application/atom+xml; charset=utf-8',
  text: 'text/plain; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};
const PAGES = {
  '/': 'index.html',
  '/privacy': 'privacy.html',
  '/terms': 'terms.html',
  // Google Play: a web way to delete an account. Washington (My Health My Data): its own policy page.
  '/delete-account': 'delete-account.html',
  '/health-data': 'health-data.html',
  '/support': 'support.html',
  // What to order (v2.5): a sample menu App Review can photograph from a second screen.
  '/test-menu': 'test-menu.html',
};

async function sendFile(res, file, status, method) {
  const body = await readFile(path.join(legalDir, file));
  res.writeHead(status, {
    'Content-Type': CONTENT_TYPES[path.extname(file)] ?? 'application/octet-stream',
    'Cache-Control': file.endsWith('.html') ? 'no-cache' : 'public, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(method === 'HEAD' ? undefined : body);
}

/** A video from legal/videos, streamed with byte ranges: Safari won't play a video without them, and seeking needs them. */
async function sendVideo(req, res, file) {
  const full = path.join(legalDir, file);
  const { size } = await stat(full);
  const headers = {
    'Content-Type': 'video/mp4',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
  };
  // One range ("bytes=0-", "bytes=100-199" or the last N bytes, "bytes=-500"); anything else gets the whole file.
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(size - Number(range[2]), 0);
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      res.writeHead(416, { ...headers, 'Content-Range': `bytes */${size}` });
      res.end();
      return;
    }
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
    stream(req, res, full, { start, end });
    return;
  }
  res.writeHead(200, { ...headers, 'Content-Length': size });
  stream(req, res, full, {});
}

function stream(req, res, full, options) {
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  // A read error after the headers went out can only end the connection.
  createReadStream(full, options)
    .on('error', () => res.destroy())
    .pipe(res);
}

/** The blog and restaurant pages, rendered once at start (site.mjs); a failure leaves the legal pages serving. */
let site = new Map();
try {
  const built = await buildSite(root);
  site = built.pages;
  console.log(`[server] site built: ${built.counts.restaurants} restaurant pages, ${built.counts.posts} posts (${built.base})`);
} catch (error) {
  console.error('[server] could not build the blog and restaurant pages', error);
}

async function serveSite(req, res) {
  const { pathname } = new URL(req.url, 'http://localhost');

  // /blog/ → /blog
  if (pathname.length > 1 && pathname.endsWith('/') && site.has(pathname.replace(/\/+$/, ''))) {
    res.writeHead(301, { Location: pathname.replace(/\/+$/, '') });
    res.end();
    return;
  }
  const page = site.get(pathname);
  if (page) {
    res.writeHead(200, {
      'Content-Type': CONTENT_TYPES[page.type],
      'Cache-Control': page.type === 'html' ? 'no-cache' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : page.body);
    return;
  }

  // Old links like /privacy.html → /privacy
  if (pathname.endsWith('.html')) {
    const clean = pathname === '/index.html' ? '/' : pathname.slice(0, -'.html'.length);
    if (PAGES[clean]) {
      res.writeHead(301, { Location: clean });
      res.end();
      return;
    }
  }

  if (/^\/videos\/[\w.-]+\.mp4$/.test(pathname)) {
    try {
      await sendVideo(req, res, pathname.slice(1));
      return;
    } catch {
      // Missing file: fall through to the 404 page.
    }
  }

  let file = PAGES[pathname];
  // style.css for the legal pages, home.css for the landing page, site.css for the blog and restaurant pages.
  if (!file && (pathname === '/style.css' || pathname === '/home.css' || pathname === '/site.css' || /^\/images\/[\w.-]+$/.test(pathname))) file = pathname.slice(1);
  if (file) {
    try {
      await sendFile(res, file, 200, req.method);
      return;
    } catch {
      // Missing file: fall through to the 404 page.
    }
  }
  await sendFile(res, '404.html', 404, req.method);
}

const handleApi = createRequestHandler({ build: path.join(root, 'dist', 'server') });

await runMigrations();

/** Menu scans (What to order) are kept 30 days (MENU_SCAN_KEEP_DAYS): deleted at start and then once a day. */
async function deleteOldMenuScans() {
  if (!process.env.DATABASE_URL) return;
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
  try {
    const { rowCount } = await pool.query(`delete from menu_scans where created_at < now() - interval '30 days'`);
    if (rowCount) console.log(`[server] deleted ${rowCount} menu scans older than 30 days`);
  } catch (error) {
    console.error(`[server] could not delete old menu scans: ${error instanceof Error ? error.name : typeof error}`);
  } finally {
    await pool.end();
  }
}
void deleteOldMenuScans();
setInterval(() => void deleteOldMenuScans(), 24 * 60 * 60 * 1000).unref();

/** An error's name and code only: the API routes log their own errors without the data inside them. */
const errorLine = (error) => (error instanceof Error ? `${error.name}${error.code ? ` ${error.code}` : ''}` : typeof error);

createServer((req, res) => {
  const pathname = (req.url ?? '/').split('?')[0];

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    handleApi(req, res, (error) => {
      if (error) console.error(`[server] API error: ${errorLine(error)}`);
      if (res.headersSent) return;
      res.writeHead(error ? 500 : 404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: error ? 'Something went wrong. Please try again.' : 'Not found' }));
    });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end();
    return;
  }
  serveSite(req, res).catch((error) => {
    console.error(`[server] page error: ${errorLine(error)}`);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
}).listen(port, () => console.log(`[server] EatME listening on port ${port}`));
