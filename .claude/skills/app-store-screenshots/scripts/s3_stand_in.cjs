// A tiny path-style S3 stand-in for screenshots on a local machine: PUT, GET, HEAD and DELETE objects and
// ListObjectsV2, kept as files. Signatures are ignored, so it listens on 127.0.0.1 only. Point the app's server at it:
//   S3_ENDPOINT=http://127.0.0.1:9000 S3_BUCKET=demo S3_PATH_STYLE=true S3_ACCESS_KEY_ID=local S3_SECRET_ACCESS_KEY=local
//
//   node s3_stand_in.cjs <data dir> [port]
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(process.argv[2] || './data');
const PORT = Number(process.argv[3] || 9000);
fs.mkdirSync(ROOT, { recursive: true });

const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function walk(dir, base = '') {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name), `${base}${e.name}/`) : [`${base}${e.name}`],
  );
}

http
  .createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const [bucket, ...rest] = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    const key = rest.join('/');
    const file = path.join(ROOT, bucket || '_', key);
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (!file.startsWith(ROOT)) return res.writeHead(400).end();
    if (req.method === 'OPTIONS') return res.writeHead(204, { 'Access-Control-Allow-Methods': '*', 'Access-Control-Allow-Headers': '*' }).end();
    if (req.method === 'GET' && !key && url.searchParams.get('list-type') === '2') {
      const prefix = url.searchParams.get('prefix') || '';
      const keys = walk(path.join(ROOT, bucket)).filter((k) => k.startsWith(prefix));
      const body = `<?xml version="1.0" encoding="UTF-8"?><ListBucketResult><Name>${xml(bucket)}</Name><Prefix>${xml(prefix)}</Prefix><KeyCount>${keys.length}</KeyCount><IsTruncated>false</IsTruncated>${keys.map((k) => `<Contents><Key>${xml(k)}</Key></Contents>`).join('')}</ListBucketResult>`;
      return res.writeHead(200, { 'Content-Type': 'application/xml' }).end(body);
    }
    if (req.method === 'PUT') {
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, Buffer.concat(chunks));
        console.log('PUT', key, Buffer.concat(chunks).length);
        res.writeHead(200, { ETag: '"local"' }).end();
      });
      return;
    }
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end('NoSuchKey');
      const data = fs.readFileSync(file);
      res.writeHead(200, { 'Content-Type': key.endsWith('.png') ? 'image/png' : 'image/jpeg', 'Content-Length': data.length, 'Cache-Control': 'no-store' });
      return req.method === 'HEAD' ? res.end() : res.end(data);
    }
    if (req.method === 'DELETE') {
      if (fs.existsSync(file)) fs.unlinkSync(file);
      return res.writeHead(204).end();
    }
    res.writeHead(405).end();
  })
  .listen(PORT, '127.0.0.1', () => console.log(`s3mock on 127.0.0.1:${PORT}, data in ${ROOT}`));
