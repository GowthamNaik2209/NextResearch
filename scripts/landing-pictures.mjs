// Takes the landing page's "What you can do here" pictures (src/components/landing/what-*.jpg) from the
// running site, light and dark, one for tablets and computers and one for phones. Signed out, so nothing
// from an account shows; analytics is blocked. Uses the Mac's Chrome, headless, in a throwaway profile.
//   node scripts/landing-pictures.mjs [baskets,protables,...]          all but the tester, from the live site
//   BASE=http://localhost:3000 node scripts/landing-pictures.mjs tester
// The tester needs a sign-in: run the local server with STAGING_SKIP_LOGIN=1 (the shared test user) for it.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.env.BASE || "https://nextresearchapp.in";
const PORT = Number(process.env.PORT || 9477);
const OUT = process.env.OUT || "src/components/landing";
// `ready`: text on the page once its figures are in. `from`: the words the picture starts at (a selector
// when it begins with "$"). `act`: clicks to make first. `wide`/`phone`: the window, and the part of it kept.
const WIDE = { win: [960, 1000], clip: [0, 960, 700], dpr: 1.7 };
const PHONE = { win: [390, 900], clip: [0, 390, 400], dpr: 2.5 };
const CHART = { win: [1024, 1700], clip: [14, 664, 484], dpr: 2.4 };
const SHOTS = {
  // Only the basket and the Nifty 50 on the chart, not its 24 stocks. On phones the chart is behind a tab.
  baskets: { url: "/baskets/industry/defenceproc", ready: "Nifty 50", from: "Performance · ", act: `[...document.querySelectorAll("button")].find((b)=>b.textContent.trim()==="Clear all")?.click();[...document.querySelectorAll("[role=tab]")].find((t)=>t.textContent.trim()==="Chart")?.click()`, wide: CHART, phone: PHONE },
  pools: { url: "/sector/defenceproc?view=pools&sector=defenceproc", ready: "Revenue", from: "$[role=dialog]", wide: WIDE, phone: PHONE },
  protables: { url: "/sector/defenceproc?view=pro&sector=defenceproc", ready: "Bharat Electronics", from: "$[role=dialog]", wide: WIDE, phone: PHONE },
  // The left column (the chart with its trades): the right one lists the account's saved rules.
  tester: { url: "/signals?t=BEL", ready: "Win rate", from: "BEL · price", wide: { ...CHART, clip: [14, 594, 433], dpr: 2.6 }, // For phones the chart is drawn narrower, so the whole of it fits with its heading and key.
    phone: { ...CHART, clip: [6, 416, 427], act: `[...document.querySelectorAll("main section")].filter((e)=>e.textContent.trim().startsWith("BEL · price")).at(-1).style.width="400px"` } },
  ipos: { url: "/ipos", ready: "Upcoming", from: "$h1", wide: WIDE, phone: PHONE },
  // The masthead and the lead story, without the strip of world prices between them.
  // A past edition, picked for a lead story that reads well and has no falls in it.
  daily: { url: "/daily/2026-12-15", ready: "Page one", from: "$h1", act: `(()=>{let e=[...document.querySelectorAll("main *")].find((x)=>!x.children.length&&x.textContent.trim()==="Brent crude");while(e&&!e.parentElement.querySelector("h1")&&!e.parentElement.textContent.includes("Page one"))e=e.parentElement;if(e)e.style.display="none"})()`, wide: WIDE, phone: PHONE },
};
const SIZES = { "": "wide", "-phone": "phone" };
const HIDE = "header[data-hue],.phone-tabbar,nextjs-portal,[aria-label^='Ask'],[class*='ask-tab']{display:none!important}*{animation:none!important;transition:none!important}";
const names = (process.argv[2] || Object.keys(SHOTS).filter((n) => n !== "tester").join(",")).split(",");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "landing-pictures-"));
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });

/** A connection to the browser or to one tab: send a command, get its answer. */
async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0;
  const waiting = new Map();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    const p = waiting.get(m.id);
    if (!p) return;
    waiting.delete(m.id);
    if (m.error) p.no(new Error(m.error.message));
    else p.ok(m.result);
  });
  const send = (method, params = {}) => new Promise((ok, no) => (waiting.set(++id, { ok, no }), ws.send(JSON.stringify({ id, method, params }))));
  const run = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;
  return { send, run };
}

/** A tab with its own storage, so light and dark can be taken side by side. */
async function page(browser) {
  const { browserContextId } = await browser.send("Target.createBrowserContext");
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank", browserContextId });
  return connect(`ws://127.0.0.1:${PORT}/devtools/page/${targetId}`);
}

async function shoot(browser, name, theme) {
  const s = SHOTS[name];
  const { send, run } = await page(browser);
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `try{localStorage.setItem("nr-theme","${theme}")}catch{}` });
  await send("Page.enable");
  await send("Network.enable");
  await send("Network.setBlockedURLs", { urls: ["*googletagmanager.com*", "*google-analytics.com*", "*/_vercel/insights/*"] });
  for (const [suffix, size] of Object.entries(SIZES)) {
    const { win, clip, dpr, act = s.act } = s[size];
    await send("Emulation.setDeviceMetricsOverride", { width: win[0], height: win[1], deviceScaleFactor: dpr, mobile: win[0] < 640 });
    await send("Page.navigate", { url: BASE + s.url });
    // Loaded, and still so for three looks in a row (the tester runs its rules again after loading).
    let ok = 0;
    for (let i = 0; i < 40 && ok < 3; i++) {
      await sleep(500);
      const loaded = await run(`document.readyState==="complete"&&document.body.innerText.includes(${JSON.stringify(s.ready)})&&!/Loading|Still loading|Running the backtest/.test(document.body.innerText)`);
      ok = loaded ? ok + 1 : 0;
    }
    if (ok < 3) console.warn(`${name}${suffix} ${theme}: not fully loaded after 20 s, check the picture`);
    await sleep(1200);
    await run(`(()=>{const c=document.createElement("style");c.textContent=${JSON.stringify(HIDE)};document.head.append(c);window.scrollTo(0,0)})()`);
    if (act) await run(act);
    // No focus box in the picture: a full-screen view puts the focus on its close button.
    await run("document.activeElement?.blur()");
    await sleep(900);
    const y = await run(`(()=>{const f=${JSON.stringify(s.from)};const e=f[0]==="$"?document.querySelector(f.slice(1)):[...document.querySelectorAll("main *")].filter((x)=>x.offsetParent&&x.textContent.trim().startsWith(f)).at(-1);return e?e.getBoundingClientRect().top+scrollY:null})()`);
    if (y == null) throw new Error(`${name}${suffix} ${theme}: nothing on the page starts with "${s.from}"`);
    const top = Math.max(0, y - (s.from === "$[role=dialog]" ? 0 : 20));
    // Only when the part kept runs below the window: this resizes the page, and the tester then starts over.
    const captureBeyondViewport = top + clip[2] > win[1];
    const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 82, captureBeyondViewport, clip: { x: clip[0], y: top, width: clip[1], height: clip[2], scale: 1 } });
    fs.writeFileSync(path.join(OUT, `what-${name}-${theme}${suffix}.jpg`), Buffer.from(data, "base64"));
    console.log(`what-${name}-${theme}${suffix}.jpg`);
  }
}

try {
  for (let i = 0; i < 60; i++) {
    await sleep(250);
    if (await fetch(`http://127.0.0.1:${PORT}/json/version`).catch(() => null)) break;
  }
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
  const browser = await connect(webSocketDebuggerUrl);
  await Promise.all(names.flatMap((n) => ["light", "dark"].map((theme) => shoot(browser, n, theme))));
} finally {
  chrome.kill();
  await sleep(500);
  fs.rmSync(profile, { recursive: true, force: true });
}
process.exit(0);
