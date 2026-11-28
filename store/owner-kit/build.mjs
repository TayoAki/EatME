// Builds the owner's submission kit: one ZIP with START-HERE.html (from guide.html), the ChatGPT plugin package, the
// review video and the listing images, for the listings that need the owner's own accounts.
//
//   node store/owner-kit/build.mjs      → store/owner-kit/dist/weight-class-submission-kit.zip (git-ignored)
//
// The guide's facts come from store/mcp/submission-manifest.json, the ChatGPT package, data/chains.json and
// store/mcp/perplexity-connector-email.md: rebuild after any of them changes. Needs the `zip` and `unzip` commands.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const fail = (message) => {
  console.error(`owner-kit: ${message}`);
  process.exit(1);
};

const manifest = JSON.parse(read('store/mcp/submission-manifest.json'));
const pluginFile = 'store/chatgpt-plugin/weight-class/plugin.json';
const plugin = JSON.parse(read(pluginFile));
const openai = plugin.extensions['com.openai'];
const data = JSON.parse(read('data/chains.json'));

// The ChatGPT ZIP must carry the plugin.json in the repo, or the owner would upload a stale package.
const pluginZip = 'store/chatgpt-plugin/weight-class-1.0.0.zip';
const zipped = execFileSync('unzip', ['-p', path.join(root, pluginZip), 'plugin.json'], { encoding: 'utf8' });
if (zipped !== read(pluginFile)) fail(`${pluginZip} is older than ${pluginFile}: rebuild it (store/chatgpt-plugin/README.md)`);

/** The Perplexity draft's subject and message, as plain text an email client keeps (no Markdown, no hard wraps). */
function perplexityEmail() {
  const lines = read('store/mcp/perplexity-connector-email.md').split('\n');
  const at = lines.findIndex((line) => line.startsWith('**Subject:**'));
  if (at < 0) fail('perplexity-connector-email.md has no **Subject:** line');
  const subject = lines[at].replace('**Subject:**', '').trim();
  const paragraphs = lines.slice(at + 1).join('\n').trim().split(/\n\s*\n/);
  const body = paragraphs.map((paragraph) => {
    const out = [];
    for (const raw of paragraph.split('\n')) {
      const line = raw.replace(/\*\*/g, '').replace(/`/g, '').trim();
      if (!out.length || line.startsWith('- ') || out[out.length - 1].endsWith(',')) out.push(line);
      else out[out.length - 1] += ` ${line}`;
    }
    return out.join('\n');
  });
  return { subject, body: body.join('\n\n') };
}

const get = (object, dotted) => dotted.split('.').reduce((value, key) => value?.[key], object);
const escapeHtml = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unescapeHtml = (text) => text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

const email = perplexityEmail();
// The sentence ends at a full stop followed by a space or the end (not the one in "$7.99").
const freeSentence = manifest.copy.description_500c.match(/It is free[\s\S]*?\.(?=\s|$)/);
if (!freeSentence || !freeSentence[0].includes('Premium')) fail('description_500c no longer has its "It is free … Premium …" sentence');
const glp1 = manifest.copy.key_features.find((feature) => feature.startsWith('GLP-1 mode: '));
if (!glp1) fail('key_features no longer has its "GLP-1 mode: …" line');

const values = {
  date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
  site: manifest.product.site_url,
  chains: String(data.chains.length),
  items: data.items.length.toLocaleString('en-US'),
  tests_positive: String(openai.review.test_cases.positive.length),
  tests_negative: String(openai.review.test_cases.negative.length),
  chatgpt_long_description: openai.interface.longDescription,
  pplx_subject: email.subject,
  pplx_body: email.body,
  glp1_feature: glp1.replace('GLP-1 mode: ', ''),
  pricing_sentence: freeSentence[0],
  alternative_to: manifest.taxonomy.alternative_to.join(', '),
  key_features: manifest.copy.key_features.map((feature) => `- ${feature}`).join('\n'),
  example_prompts: manifest.copy.example_prompts.join('\n'),
  tags: manifest.taxonomy.tags.join(', '),
  appstore_count: String(fs.readdirSync(path.join(root, 'store/screenshots/ios-6.9')).filter((file) => file.endsWith('.png')).length),
};

let html = read('store/owner-kit/guide.html').replace(/{{(m:)?([\w.]+)}}/g, (whole, fromManifest, key) => {
  const value = fromManifest ? get(manifest, key) : values[key];
  if (typeof value !== 'string' || !value) fail(`no value for ${whole}`);
  return escapeHtml(value);
});
html = html.replace(/<!-- The template for START-HERE\.html[\s\S]*?-->\n/, '');
if (/{{|}}/.test(html)) fail('a {{…}} placeholder is left in the guide');
for (const [, max, text] of html.matchAll(/<pre class="[^"]*" data-max="(\d+)">([\s\S]*?)<\/pre>/g)) {
  const length = unescapeHtml(text).length;
  if (length > Number(max)) fail(`a box is limited to ${max} characters and has ${length}: ${unescapeHtml(text).slice(0, 60)}…`);
}

// Stage the folder, then zip it.
const dist = path.join(here, 'dist');
const name = 'Weight-Class-submission-kit';
const stage = path.join(dist, name);
fs.rmSync(stage, { recursive: true, force: true });
const put = (from, to) => {
  const target = path.join(stage, to);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(root, from), target);
};
fs.mkdirSync(stage, { recursive: true });
fs.writeFileSync(path.join(stage, 'START-HERE.html'), html);
put(pluginZip, 'chatgpt/weight-class-1.0.0.zip');
put('legal/videos/weight-class-review-walkthrough.mp4', 'video/weight-class-review-walkthrough.mp4');
put('legal/images/app-icon.png', 'images/icon/app-icon-1024.png');
put('legal/images/app-icon-400.png', 'images/icon/app-icon-400.png');
put('store/directory-assets/icon-240.png', 'images/icon/app-icon-240.png');
put('legal/images/og.png', 'images/social/og.png');
const listPng = (dir) => fs.readdirSync(path.join(root, dir)).filter((file) => file.endsWith('.png')).sort();
for (const file of listPng('store/screenshots/ios-6.9')) put(`store/screenshots/ios-6.9/${file}`, `images/app-store/${file}`);
for (const file of listPng('store/directory-assets').filter((file) => /^\d\d-/.test(file))) put(`store/directory-assets/${file}`, `images/website/${file}`);

const out = path.join(dist, 'weight-class-submission-kit.zip');
fs.rmSync(out, { force: true });
execFileSync('zip', ['-r', '-X', '-q', out, name], { cwd: dist });
fs.rmSync(stage, { recursive: true, force: true });
const listing = execFileSync('unzip', ['-l', out], { encoding: 'utf8' }).trim().split('\n');
console.log(`${path.relative(root, out)}: ${(fs.statSync(out).size / 1e6).toFixed(1)} MB, ${listing.at(-1).trim()}`);
