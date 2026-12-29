// Dev tool: capture the entry's 1280 x 480 screenshots from the real game in
// headless Chrome over the DevTools protocol. The grader never runs this
// file; it only reads the JPEGs it leaves in screenshots/.
//
//   node tools/capture-shots.mjs [--chrome <path>]

import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const gameDir = join(root, 'game');
const outDir = join(root, 'screenshots');

const argAt = process.argv.indexOf('--chrome');
const candidates = [
  argAt !== -1 ? process.argv[argAt + 1] : null,
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);
const chrome = candidates.find((p) => existsSync(p));
if (!chrome) throw new Error('Chrome not found; pass --chrome <path> or set CHROME_PATH');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(gameDir, normalize(pathname)));
  if (file !== gameDir && !file.startsWith(gameDir + sep)) {
    response.writeHead(403).end('forbidden');
    return;
  }
  try {
    if (!statSync(file).isFile()) throw new Error('not a file');
    response.writeHead(200, {
      'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    response.end(readFileSync(file));
  } catch {
    response.writeHead(404).end('not found');
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;

const debugPort = 9300 + Math.floor(Math.random() * 400);
const profile = join(tmpdir(), `frostline-chrome-${process.pid}`);
const child = spawn(chrome, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--no-default-browser-check', '--mute-audio',
  `--remote-debugging-port=${debugPort}`,
  `--user-data-dir=${profile}`,
  '--window-size=1280,480', '--force-device-scale-factor=1',
  'about:blank',
], { stdio: 'ignore' });

let page = null;
for (let i = 0; i < 80 && !page; i += 1) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
    page = list.find((t) => t.type === 'page');
  } catch {
    // Chrome is still starting.
  }
  if (!page) await sleep(200);
}
if (!page) throw new Error('Chrome did not expose a page target');

const ws = new WebSocket(page.webSocketDebuggerUrl);
const pending = new Map();
let nextId = 0;
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
});
await new Promise((ok, fail) => {
  ws.addEventListener('open', ok);
  ws.addEventListener('error', fail);
});
const send = (method, params = {}) => new Promise((ok, fail) => {
  const id = (nextId += 1);
  pending.set(id, (msg) => (msg.error ? fail(new Error(JSON.stringify(msg.error))) : ok(msg.result)));
  ws.send(JSON.stringify({ id, method, params }));
});

await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 480, deviceScaleFactor: 1, mobile: false });
mkdirSync(outDir, { recursive: true });

const shots = [
  { name: '1-match.jpg', query: '?shot=match&seed=1', quality: 86 },
  { name: '2-aim.jpg', query: '?shot=aim&seed=1', quality: 86 },
  { name: '3-end.jpg', query: '?shot=end&seed=1', quality: 86 },
  { name: '4-title.jpg', query: '?shot=title&seed=1', quality: 86 },
];

for (const shot of shots) {
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html${shot.query}` });
  await sleep(700);
  let ready = false;
  for (let i = 0; i < 100 && !ready; i += 1) {
    const r = await send('Runtime.evaluate', { expression: 'Boolean(window.__shotReady)', returnByValue: true });
    if (r.result?.value) ready = true;
    else await sleep(120);
  }
  if (!ready) throw new Error(`${shot.name}: the staged scene never set __shotReady`);
  const shotResult = await send('Page.captureScreenshot', {
    format: 'jpeg',
    quality: shot.quality,
    clip: { x: 0, y: 0, width: 1280, height: 480, scale: 1 },
    captureBeyondViewport: false,
  });
  const bytes = Buffer.from(shotResult.data, 'base64');
  writeFileSync(join(outDir, shot.name), bytes);
  console.log(`${shot.name}: ${bytes.length} bytes${bytes.length > 262144 ? '  (OVER 256 KiB!)' : ''}`);
}

ws.close();
child.kill();
server.close();
await sleep(300);
try {
  rmSync(profile, { recursive: true, force: true });
} catch {
  // A locked temp profile is harmless.
}
