// Retakes the landing hero's map pictures (src/components/landing/hero-map-<slug>-<theme>.jpg) from the
// explorer. Run it when one of those maps changes: node scripts/capture-hero-maps.mjs [slug ...]
// BASE=http://localhost:3000 points it at a dev server (default: the live site). macOS (sips) and Chrome.
// Same headless-Chrome approach as check-crossings.mjs, with a throwaway profile.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const slugs = process.argv.slice(2).length ? process.argv.slice(2) : ['datacenter', 'defenceproc', 'railways'];
const BASE = process.env.BASE || 'https://nextresearchapp.in';
const PORT = Number(process.env.PORT || 9456);
const OUT = path.join(import.meta.dirname, '../src/components/landing');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'heromaps-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${tmp}/profile`, '--use-angle=metal',
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank',
], { stdio: 'ignore' });

async function open() {
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pend = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); pend.get(m.id)?.(m); pend.delete(m.id); });
  return (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });
}

// Hides the breadcrumb and zoom button over the canvas (they do nothing in a picture); returns the canvas box.
const PREPARE = `(()=>{const c=document.querySelector('canvas').getBoundingClientRect();
  for(const e of document.querySelectorAll('button,nav,div,ol')){const q=e.getBoundingClientRect();
    if(q.x>=c.x&&q.right<=c.right&&q.y>=c.y&&q.bottom<c.y+52&&q.height>10&&q.width<200&&(/^Product/.test(e.textContent.trim())||(e.tagName==='BUTTON'&&!e.textContent.trim())))e.style.visibility='hidden'}
  return {x:c.x,y:c.y,width:c.width}})()`;

try {
  for (let i = 0, up = false; i < 60 && !up; i++) { await sleep(250); up = await fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.ok, () => false); }
  for (const slug of slugs) for (const theme of ['dark', 'light']) {
    const send = await open();
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 690, deviceScaleFactor: 2, mobile: false });
    await send('Page.navigate', { url: `${BASE}/sector/${slug}/explore` });
    await sleep(2500);
    await send('Runtime.evaluate', { expression: `document.documentElement.setAttribute('data-theme','${theme}')` });
    await sleep(5000);
    const box = (await send('Runtime.evaluate', { expression: PREPARE, returnByValue: true })).result.value;
    if (!box) throw new Error(`${slug}: no map on the page`);
    // 4:3, starting 36px down the canvas (the empty strip above the labels).
    const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: box.x, y: box.y + 36, width: box.width, height: box.width * 0.75, scale: 1 } });
    const png = path.join(tmp, `${slug}-${theme}.png`);
    fs.writeFileSync(png, Buffer.from(shot.data, 'base64'));
    execFileSync('sips', [png, '-s', 'format', 'jpeg', '-s', 'formatOptions', '82', '--out', path.join(OUT, `hero-map-${slug}-${theme}.jpg`)], { stdio: 'ignore' });
    console.log(`${slug} ${theme}`);
  }
} finally {
  chrome.kill();
  await sleep(500);
  fs.rmSync(tmp, { recursive: true, force: true });
}
