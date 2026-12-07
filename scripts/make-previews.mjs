// Makes the still pictures of the real Marigold invitation that the marketing pages show (DS-35), so those pages need no
// live invitation frames. Each picture is a screenshot of the running app's own preview, with the music button hidden.
//
//   node scripts/make-previews.mjs            (the web app must be running on http://localhost:3000)
//
// Needs `playwright-core` and Chrome or Edge installed (it is not a dependency of the site; install it somewhere
// temporary: `npm i --no-save playwright-core`). Output: web/public/previews/*.webp, 780 px wide (2x of a 390 px phone).
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("../web/node_modules/sharp");
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");

const WEB = process.env.WEB ?? "http://localhost:3000";
const OUT = new URL("../web/public/previews/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
mkdirSync(OUT, { recursive: true });

// Every template in templates/: its cover, and the part of the invitation where its colours show, once for each colour.
// Marigold also gets three single pictures the features page uses.
const templatesDir = new URL("../templates/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const ids = readdirSync(templatesDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
// name, template, colour, where ("top", a section name, or a pixel offset), picture height
const SHOTS = [];
for (const id of ids) {
  const manifest = JSON.parse(readFileSync(`${templatesDir}${id}/manifest.json`, "utf8"));
  SHOTS.push([`${id}-cover`, id, manifest.defaults.colorPreset, "top", 640]);
  const colors = Object.keys(manifest.colorPresets);
  // a design with one colour shows the invitation just after it opens; the others show a section in each colour
  for (const color of colors) SHOTS.push([`${id}-${color}-inside`, id, color, colors.length === 1 ? "opened" : "journey", colors.length === 1 ? 640 : 500]);
}
SHOTS.push(["events-card", "marigold", "rose", "events", 640], ["marigold-reply", "marigold", "marigold", "rsvp", 640], ["guestbook-card", "marigold", "forest", "guestbook", 735]);

// ONLY=noor,marigold makes the pictures of those templates only
const only = process.env.ONLY?.split(",");
const browser = await chromium.launch({ channel: process.env.CHANNEL });
for (const [name, id, color, where, height] of SHOTS.filter(([, id]) => !only || only.includes(id))) {
  const page = await browser.newPage({ viewport: { width: 390, height }, deviceScaleFactor: 2 });
  await page.goto(`${WEB}/preview/${id}?bride=Meera&groom=Dev&date=2027-02-13&color=${color}`, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: ".music,[data-music-button],.plate__prompt,.gate__prompt,.cover__hint,.cover__skip{display:none!important}" });
  if (where === "opened") {
    await page.click("[data-open]", { force: true });
    await page.waitForTimeout(3600); // the opening, then the invitation settles
  }
  await page.evaluate((w) => {
    const y = w === "top" || w === "opened" ? 0 : typeof w === "number" ? w : (document.querySelector(`[data-section="${w}"]`)?.getBoundingClientRect().top ?? 0) + window.scrollY - 20;
    window.scrollTo({ top: y, behavior: "instant" });
  }, where);
  await page.waitForTimeout(1500); // petals settle and the sections fade in
  const png = await page.screenshot();
  const info = await sharp(png).webp({ quality: 80, effort: 5 }).toFile(`${OUT}${name}.webp`);
  console.log(name.padEnd(24), `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
  await page.close();
}
await browser.close();
