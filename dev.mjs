// Local preview with auto refresh. Run: node dev.mjs   (optional: node dev.mjs 3000)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.argv[2]) || 8765;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const tabs = new Set();

// Added to the page only here, never to the file on disk. Also reloads after the server restarts.
const client = `<script>(()=>{let lost=false;const s=new EventSource('/__reload');
s.onmessage=()=>location.reload();s.onerror=()=>{lost=true};s.onopen=()=>{if(lost)location.reload()}})()</script>`;
// The offline cache would get in the way of live edits, so it is switched off during preview.
const noCache = `self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('bakecost-')).map(n=>caches.delete(n)))).then(()=>self.registration.unregister())));`;

http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
  if (url === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
    res.write('retry: 500\n\n');
    tabs.add(res);
    req.on('close', () => tabs.delete(res));
    return;
  }
  const send = (code, type, body) => res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(body);
  if (url === '/sw.js') return send(200, types['.js'], noCache);
  const file = path.join(root, url.endsWith('/') ? url + 'index.html' : url);
  if (!file.startsWith(root + path.sep) || url.split('/').some(p => p.startsWith('.'))) return send(404, 'text/plain', 'Not found');
  fs.readFile(file, (err, body) => {
    if (err) return send(404, 'text/plain', 'Not found');
    const ext = path.extname(file);
    send(200, types[ext] || 'application/octet-stream', ext === '.html' ? body.toString().replace('</body>', () => client + '</body>') : body);
  });
}).listen(port, '127.0.0.1', () => console.log(`Bake Cost: http://127.0.0.1:${port}/  (refreshes when you save)`));

let timer;
fs.watch(root, { recursive: true }, (_, name) => {
  if (!name || name.split(path.sep).some(p => p.startsWith('.'))) return;
  clearTimeout(timer);
  timer = setTimeout(() => tabs.forEach(t => t.write('data: reload\n\n')), 80);
});
