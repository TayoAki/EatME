// Films walkthrough.html into the MP4 the plugin review links to (legal/videos/, served at /videos/).
//
//   node store/chatgpt-plugin/demo/record.cjs [out.mp4] [--server <mcp url>]
//
// Needs Playwright's Chromium and ffmpeg with libx264. The page calls the live MCP server (or --server) for every
// case and the run stops without writing a video if any call fails.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const { chromium } = require('playwright');

const pluginRoot = path.join(__dirname, '..'); // store/chatgpt-plugin: the page reads ../weight-class/plugin.json
const args = process.argv.slice(2);
const serverAt = args.indexOf('--server');
const mcp = serverAt >= 0 ? args.splice(serverAt, 2)[1] : null;
const out = path.resolve(args[0] || path.join(__dirname, '../../../legal/videos/weight-class-review-walkthrough.mp4'));

const TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.png': 'image/png' };
const files = http.createServer((req, res) => {
  const file = path.join(pluginRoot, decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!file.startsWith(pluginRoot + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((resolve) => files.listen(0, '127.0.0.1', resolve));
  const page_url = `http://127.0.0.1:${files.address().port}/demo/walkthrough.html${mcp ? `?server=${encodeURIComponent(mcp)}` : ''}`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'walkthrough-'));
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const browser = await chromium.launch(proxy ? { proxy: { server: proxy, bypass: '127.0.0.1,localhost' } } : {});
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: { dir, size: { width: 1920, height: 1080 } },
  });
  const started = Date.now();
  const page = await context.newPage();
  await page.goto(page_url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.demo && window.demo.ready);
  const offset = (Date.now() - started) / 1000; // the raw recording starts with the blank page; cut it
  const { errors } = await page.evaluate(() => window.demo.play());
  await page.waitForTimeout(600);
  const video = page.video();
  await context.close();
  await browser.close();
  files.close();
  if (errors.length) {
    console.error(`The walkthrough failed, no video written:\n${errors.join('\n')}`);
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error', '-ss', offset.toFixed(2), '-i', await video.path(),
    '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', out,
  ]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`${out}: ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
})();
