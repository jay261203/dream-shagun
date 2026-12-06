// Makes the short silent loop the home page hero shows: the real Sealed With Love invitation opening, as an animated
// WebP, with no "Skip" link, music button or other interface on it.
//
//   node scripts/make-hero-clip.mjs            (the web app must be running on http://localhost:3000)
//
// The opening is recorded with Chrome's own screencast, so it is the real animation at its real speed; frames closer
// together than STEP are dropped to keep the file small. Needs `playwright-core` and Chrome or Edge (see make-previews.mjs).
// Output: web/public/previews/hero-sealed-with-love.webp
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("../web/node_modules/sharp");
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");

const WEB = process.env.WEB ?? "http://localhost:3000";
const OUT = new URL("../web/public/previews/hero-sealed-with-love.webp", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const W = 300, H = 492, SCALE = 1.5, STEP = 66;

const browser = await chromium.launch({ channel: process.env.CHANNEL });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
await page.goto(`${WEB}/preview/sealed-with-love?bride=Meera&groom=Dev&date=2027-02-13&music=0`, { waitUntil: "networkidle" });
await page.addStyleTag({ content: ".music,[data-music-button],[data-skip],.cover__skip,.cover__hint{display:none!important}" });
await page.waitForTimeout(1200);

const cdp = await page.context().newCDPSession(page);
const raw = [];
cdp.on("Page.screencastFrame", (f) => {
  raw.push({ t: f.metadata.timestamp * 1000, data: f.data });
  cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, maxWidth: Math.round(W * SCALE), maxHeight: Math.round(H * SCALE), everyNthFrame: 1 });
await page.waitForTimeout(900); // the closed envelope, held
await page.click("[data-open]", { force: true });
await page.waitForTimeout(4200); // the opening, then the invitation settles
await cdp.send("Page.stopScreencast");
await browser.close();

// keep a frame at most every STEP ms; each frame lasts until the next kept one; the first and last are held longer
const kept = [];
for (const f of raw) if (!kept.length || f.t - kept[kept.length - 1].t >= STEP) kept.push(f);
const delays = kept.map((f, i) => (i < kept.length - 1 ? Math.round(kept[i + 1].t - f.t) : 1800));
delays[0] = Math.max(delays[0], 900);
const frames = await Promise.all(kept.map((f) => sharp(Buffer.from(f.data, "base64")).resize(Math.round(W * SCALE)).webp({ quality: 62 }).toBuffer()));

const info = await sharp(frames, { join: { animated: true } }).webp({ quality: 62, effort: 5, loop: 0, delay: delays }).toFile(OUT);
console.log(`${raw.length} raw, ${frames.length} kept, ${(info.size / 1024).toFixed(0)} KB, ${(delays.reduce((a, b) => a + b, 0) / 1000).toFixed(1)} s -> ${OUT}`);
