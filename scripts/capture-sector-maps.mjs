// Takes the industry pages' map pictures from the 3D explorer into src/app/sector/[slug]/maps/, then
// rewrites the list in index.ts there: <slug>-light.jpg and <slug>-dark.jpg (4:3, shown from tablets up).
// Run it when a map changes:
//   node scripts/capture-sector-maps.mjs [slug ...]        (no slugs: every industry and policy with a 3D map)
// PHONE=1 takes the phone pictures instead (<slug>-light-phone.jpg, <slug>-dark-phone.jpg): upright, from a
// narrow map, so the labels are large on a phone. A page with no phone pictures shows the 4:3 one on phones.
// BASE=http://localhost:3000 points it at a dev server (default: the live site). MISSING=1 takes only the
// maps with no picture yet. A map that does not load is skipped with a warning. macOS (sips) and Chrome.
// The same headless-Chrome approach as scripts/capture-hero-maps.mjs, with a throwaway profile.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = process.env.BASE || 'https://nextresearchapp.in';
const PORT = Number(process.env.PORT || 9456);
const OUT = path.join(import.meta.dirname, '../src/app/sector/[slug]/maps');
const PHONE = !!process.env.PHONE;
// At 1024px wide the explorer keeps its desktop layout with the narrowest map (about 550px).
const WINDOW = PHONE ? { width: 1024, height: 760 } : { width: 1280, height: 690 };
const suffix = PHONE ? '-phone' : '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Every map the site lists, from its own picker data (an index page has a heatmap, not a 3D map).
async function allSlugs() {
  const html = await (await fetch(`${BASE}/sitemap.xml`)).text();
  const slugs = [...new Set([...html.matchAll(/\/sector\/([a-z0-9-]+)</g)].map((m) => m[1]))];
  return slugs.filter((s) => !/^nifty/.test(s)).sort();
}

const has = (slug) => ['dark', 'light'].every((t) => fs.existsSync(path.join(OUT, `${slug}-${t}${suffix}.jpg`)));
const slugs = (process.argv.slice(2).length ? process.argv.slice(2) : await allSlugs()).filter((s) => !process.env.MISSING || !has(s));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sectormaps-'));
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
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });
  return { send, close: () => fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`).catch(() => {}) };
}

// Hides the breadcrumb and zoom button over the canvas (they do nothing in a picture); returns the canvas box.
const PREPARE = `(()=>{const el=document.querySelector('canvas');if(!el)return null;const c=el.getBoundingClientRect();
  for(const e of document.querySelectorAll('button,nav,div,ol')){const q=e.getBoundingClientRect();
    if(q.x>=c.x&&q.right<=c.right&&q.y>=c.y&&q.bottom<c.y+52&&q.height>10&&q.width<200&&(/^Product/.test(e.textContent.trim())||(e.tagName==='BUTTON'&&!e.textContent.trim())))e.style.visibility='hidden'}
  return {x:c.x,y:c.y,width:c.width,height:c.height}})()`;

try {
  for (let i = 0, up = false; i < 60 && !up; i++) { await sleep(250); up = await fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.ok, () => false); }
  for (const slug of slugs) {
    for (const theme of ['dark', 'light']) {
      const { send, close } = await open();
      await send('Page.enable');
      await send('Emulation.setDeviceMetricsOverride', { ...WINDOW, deviceScaleFactor: 1.5, mobile: false });
      await send('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('nr-theme','${theme}')}catch(e){}` });
      await send('Page.navigate', { url: `${BASE}/sector/${slug}/explore` });
      let box = null;
      // The explorer's script, then the model: wait for the canvas, then let the labels settle.
      for (let n = 0; n < 150 && !box; n++) { await sleep(1000); box = (await send('Runtime.evaluate', { expression: PREPARE, returnByValue: true })).result.value; }
      if (!box) { console.warn(`${slug} ${theme}: no map on the page, skipped`); await close(); continue; }
      await send('Runtime.evaluate', { expression: `document.documentElement.setAttribute('data-theme','${theme}')` });
      await sleep(5000);
      box = (await send('Runtime.evaluate', { expression: PREPARE, returnByValue: true })).result.value;
      // From 36px down the canvas (the empty strip above the labels): 4:3 saved 960px wide (the page shows it up to
      // about 600px), or the whole narrow map for a phone, saved as taken (about 820px wide).
      const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: box.x, y: box.y + 36, width: box.width, height: PHONE ? box.height - 36 : box.width * 0.75, scale: 1 } });
      const png = path.join(tmp, `${slug}-${theme}.png`);
      fs.writeFileSync(png, Buffer.from(shot.data, 'base64'));
      execFileSync('sips', [png, ...(PHONE ? [] : ['--resampleWidth', '960']), '-s', 'format', 'jpeg', '-s', 'formatOptions', '62', '--out', path.join(OUT, `${slug}-${theme}${suffix}.jpg`)], { stdio: 'ignore' });
      await close();
      console.log(`${slug} ${theme}`);
    }
  }
} finally {
  const gone = new Promise((r) => chrome.once('exit', r));
  chrome.kill();
  await Promise.race([gone, sleep(5000)]);
  // Chrome's helpers can still be writing to the profile for a moment.
  try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 8, retryDelay: 400 }); } catch { console.warn(`left behind: ${tmp}`); }
}

// The list: every slug with both pictures in the folder, with its phone pictures when it has both of those.
const there = (f) => fs.existsSync(path.join(OUT, f));
const have = fs.readdirSync(OUT).filter((f) => f.endsWith('-light.jpg')).map((f) => f.slice(0, -'-light.jpg'.length)).filter((s) => there(`${s}-dark.jpg`)).sort();
const phone = new Set(have.filter((s) => there(`${s}-light-phone.jpg`) && there(`${s}-dark-phone.jpg`)));
const id = (s) => s.replace(/[^a-zA-Z0-9]/g, '_');
const file = path.join(OUT, 'index.ts');
const head = fs.readFileSync(file, 'utf8').split('export const MAP_PICTURES')[0].replace(/^import [a-zA-Z0-9_]+ from "\.\/.*\.jpg";\n/gm, '');
const imports = have.flatMap((s) => [
  `import ${id(s)}Dark from "./${s}-dark.jpg";`,
  ...(phone.has(s) ? [`import ${id(s)}DarkPhone from "./${s}-dark-phone.jpg";`] : []),
  `import ${id(s)}Light from "./${s}-light.jpg";`,
  ...(phone.has(s) ? [`import ${id(s)}LightPhone from "./${s}-light-phone.jpg";`] : []),
]).join('\n');
const [first, ...rest] = head.split('\n');
const entry = (s) => `{ light: ${id(s)}Light, dark: ${id(s)}Dark${phone.has(s) ? `, phone: { light: ${id(s)}LightPhone, dark: ${id(s)}DarkPhone }` : ''} }`;
fs.writeFileSync(file, `${first}\n${imports}\n${rest.join('\n')}export const MAP_PICTURES: Partial<Record<string, MapPicture>> = {\n${have.map((s) => `  ${/^[a-z_$][a-z0-9_$]*$/i.test(s) ? s : JSON.stringify(s)}: ${entry(s)},`).join('\n')}\n};\n`);
console.log(`index.ts lists ${have.length} maps, ${phone.size} with phone pictures`);
