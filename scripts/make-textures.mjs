// Draws the materials the realistic templates use (DS-35): wood grain, sandstone, linen, paper fibres, velvet pile and wax. They are
// made from fractal noise and lit like a relief with SVG filters, rendered once here, and saved as small grayscale WebP tiles that
// repeat without a seam. The templates tint them with a colour (background-blend-mode: multiply), so one picture serves every
// colour preset. Nothing is photographed or taken from anywhere else.
//
//   node scripts/make-textures.mjs        (needs playwright-core and Chrome or Edge, like make-previews.mjs)
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("../web/node_modules/sharp");
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");
const OUT = new URL("../template-src/textures/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
mkdirSync(OUT, { recursive: true });

const N = 512; // the tile
// Each recipe is a filter body. `t` is a tile of noise; feTile repeats it across the 3x3 area, so the lighting at the tile's
// edges sees its neighbours and the cropped centre tile repeats seamlessly.
const turb = (freq, oct, seed, extra = "") => `<feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${oct}" seed="${seed}" stitchTiles="stitch" x="0" y="0" width="${N}" height="${N}" ${extra}`;
const RECIPES = {
  // vertical grain: stretched noise, a second finer fibre layer, then relief lighting
  wood: `${turb("0.20 0.005", 5, 7)} result="g"/><feTile in="g" result="gg"/>
    ${turb("0.55 0.018", 3, 2)} result="f"/><feTile in="f" result="ff"/>
    <feComposite in="gg" in2="ff" operator="arithmetic" k1="0" k2=".7" k3=".45" k4="0" result="h"/>
    <feDiffuseLighting in="h" surfaceScale="2.6" diffuseConstant="1.15" lighting-color="#fff" result="lit"><feDistantLight azimuth="235" elevation="60"/></feDiffuseLighting>
    <feColorMatrix in="gg" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.1 0 0 0 .65" result="rings"/>
    <feComposite in="rings" in2="lit" operator="arithmetic" k1="0" k2=".55" k3="1" k4="-.05"/>`,
  stone: `${turb("0.03", 5, 3)} result="n"/><feTile in="n" result="nn"/>
    ${turb("0.85", 2, 9)} result="fine"/><feTile in="fine" result="ff"/>
    <feComposite in="nn" in2="ff" operator="arithmetic" k1="0" k2=".8" k3=".32" k4="0" result="h"/>
    <feDiffuseLighting in="h" surfaceScale="3.4" diffuseConstant="1" lighting-color="#fff" result="lit"><feDistantLight azimuth="225" elevation="56"/></feDiffuseLighting>
    <feComponentTransfer in="lit"><feFuncR type="linear" slope=".9" intercept=".02"/><feFuncG type="linear" slope=".9" intercept=".02"/><feFuncB type="linear" slope=".9" intercept=".02"/></feComponentTransfer>`,
  linen: `${turb("0.9 0.05", 3, 4)} result="a"/><feTile in="a" result="aa"/>
    ${turb("0.05 0.9", 3, 8)} result="b"/><feTile in="b" result="bb"/>
    <feComposite in="aa" in2="bb" operator="arithmetic" k1="0" k2=".5" k3=".5" k4="0" result="h"/>
    <feDiffuseLighting in="h" surfaceScale="1.7" diffuseConstant="1" lighting-color="#fff" result="lit"><feDistantLight azimuth="240" elevation="58"/></feDiffuseLighting>
    <feComponentTransfer in="lit"><feFuncR type="linear" slope=".92" intercept=".04"/><feFuncG type="linear" slope=".92" intercept=".04"/><feFuncB type="linear" slope=".92" intercept=".04"/></feComponentTransfer>`,
  paper: `${turb("0.45", 4, 5)} result="h0"/><feTile in="h0" result="h"/>
    <feDiffuseLighting in="h" surfaceScale=".95" diffuseConstant="1.02" lighting-color="#fff" result="lit"><feDistantLight azimuth="230" elevation="66"/></feDiffuseLighting>
    <feComponentTransfer in="lit"><feFuncR type="linear" slope=".95" intercept=".04"/><feFuncG type="linear" slope=".95" intercept=".04"/><feFuncB type="linear" slope=".95" intercept=".04"/></feComponentTransfer>`,
  // velvet pile: fine bright specks on a mid grey, used as an overlay
  velvet: `${turb("1.3", 2, 6)} result="n0"/><feTile in="n0" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 1" result="grey"/>
    <feColorMatrix in="n" type="matrix" values="1.8 0 0 0 -.5  1.8 0 0 0 -.5  1.8 0 0 0 -.5  0 0 0 0 1"/>`,
};

const browser = await chromium.launch({ channel: process.env.CHANNEL });
for (const [name, body] of Object.entries(RECIPES)) {
  const page = await browser.newPage({ viewport: { width: N * 3, height: N * 3 } });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N * 3}" height="${N * 3}"><filter id="f" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width="${N * 3}" height="${N * 3}" color-interpolation-filters="sRGB">${body}</filter><rect width="${N * 3}" height="${N * 3}" filter="url(#f)"/></svg>`;
  await page.setContent(`<body style="margin:0;background:#fff">${svg}</body>`);
  await page.waitForTimeout(400);
  const shot = await page.screenshot({ clip: { x: N, y: N, width: N, height: N } });
  const info = await sharp(shot).grayscale().webp({ quality: name === "velvet" ? 70 : 78, effort: 5 }).toFile(`${OUT}${name}.webp`);
  console.log(name.padEnd(8), `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
  await page.close();
}
await browser.close();
