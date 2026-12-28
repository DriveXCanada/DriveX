// Zero-dependency static server for the DriveX website.
// Serves ./public. Railway (or any Node host) sets PORT.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT) || 3000;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

// Link previews (og:image, og:url) need absolute URLs on the domain the visitor used.
// Pages are written with https://drivexcanada.com; swap in the request's host when it is
// one of ours (apex, www, or a Railway domain) so previews work on every address.
const CANONICAL = 'https://drivexcanada.com';
const OUR_HOST = /^(?:www\.)?drivexcanada\.com$|^[a-z0-9-]+\.up\.railway\.app$/i;

function send(req, res, status, file) {
  const ext = path.extname(file);
  const headers = {
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    // HTML and CSS revalidate on every visit so a deploy shows up straight away.
    'Cache-Control': ext === '.html' || ext === '.css' ? 'no-cache' : 'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  };
  if (ext !== '.html') {
    res.writeHead(status, headers);
    if (req.method === 'HEAD') return res.end();
    return fs.createReadStream(file).pipe(res);
  }
  fs.readFile(file, 'utf8', (err, html) => {
    if (err) return res.writeHead(500).end();
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().replace(/:\d+$/, '');
    if (OUR_HOST.test(host)) html = html.split(CANONICAL).join(`https://${host.toLowerCase()}`);
    const body = Buffer.from(html, 'utf8');
    res.writeHead(status, { ...headers, 'Content-Length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  });
}

http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end();
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
    return;
  }
  let file = path.normalize(path.join(ROOT, pathname));
  if (!file.startsWith(ROOT)) {
    res.writeHead(403).end();
    return;
  }
  fs.stat(file, (err, stat) => {
    if (!err && stat.isDirectory()) file = path.join(file, 'index.html');
    fs.stat(file, (err2, stat2) => {
      if (err2 || !stat2.isFile()) return send(req, res, 404, path.join(ROOT, '404.html'));
      send(req, res, 200, file);
    });
  });
}).listen(PORT, () => console.log(`DriveX site on http://localhost:${PORT}`));
