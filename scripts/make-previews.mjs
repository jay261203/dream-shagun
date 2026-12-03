// Makes the still pictures of the real Marigold invitation that the marketing pages show (DS-35), so those pages need no
// live invitation frames. Each picture is a screenshot of the running app's own preview, with the music button hidden.
//
//   node scripts/make-previews.mjs            (the web app must be running on http://localhost:3000)
//
// Needs `playwright-core` and Chrome or Edge installed (it is not a dependency of the site; install it somewhere
// temporary: `npm i --no-save playwright-core`). Output: web/public/previews/*.webp, 780 px wide (2x of a 390 px phone).
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("../web/node_modules/sharp");
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");

const WEB = process.env.WEB ?? "http://localhost:3000";
const OUT = new URL("../web/public/previews/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
mkdirSync(OUT, { recursive: true });

// name, colour look, how far down the invitation (px at 390 wide), picture height
const SHOTS = [
  ["marigold-cover", "marigold", 0, 640],
  ["marigold-inside", "marigold", 800, 500],
  ["rose-inside", "rose", 800, 500],
  ["forest-inside", "forest", 800, 500],
  ["rose-events", "rose", 1166, 500],
  ["marigold-reply", "marigold", 2234, 500],
  ["forest-guestbook", "forest", 3830, 500],
];

const browser = await chromium.launch({ channel: process.env.CHANNEL });
for (const [name, color, offset, height] of SHOTS) {
  const page = await browser.newPage({ viewport: { width: 390, height }, deviceScaleFactor: 2 });
  await page.goto(`${WEB}/preview/marigold?bride=Meera&groom=Dev&date=2027-02-13&color=${color}`, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: ".music,[data-music-button]{display:none!important}" });
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), offset);
  await page.waitForTimeout(1500); // petals settle and the sections fade in
  const png = await page.screenshot();
  const info = await sharp(png).webp({ quality: 80, effort: 5 }).toFile(`${OUT}${name}.webp`);
  console.log(name.padEnd(18), `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
  await page.close();
}
await browser.close();
