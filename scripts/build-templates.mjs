// Builds the wedding templates from their shared base and their own design files (DS-35).
//
//   node scripts/build-templates.mjs
//
// template-src/base.css, base.sections.html and base.effects.js are what every one of these templates shares: the
// buttons, the events and timeline, the reply form, the guestbook, the gift page, the share button, the countdown, the
// scroll reveal and the music button. template-src/designs/<id>/ holds what makes a design its own: cover.html (the
// cover), design.css (its look, loaded after the base so it can override it) and manifest.json (colours, fonts, name).
// The result goes to templates/<id>/ (template.html, styles.css, effects.js, manifest.json) and is committed, because
// that folder is what the app loads. Marigold is older and is kept as it is, not built from this base.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "template-src");
const read = (...p) => readFileSync(path.join(src, ...p), "utf8");

const base = { kinds: read("base.kinds.css"), css: read("base.css"), sections: read("base.sections.html"), effects: read("base.effects.js") };
const designs = readdirSync(path.join(src, "designs"), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);

for (const id of designs) {
  const out = path.join(root, "templates", id);
  mkdirSync(out, { recursive: true });
  const manifest = JSON.parse(read("designs", id, "manifest.json"));
  if (manifest.id !== id) throw new Error(`${id}: manifest id is ${manifest.id}`);
  writeFileSync(path.join(out, "template.html"), read("designs", id, "cover.html") + base.sections);
  writeFileSync(path.join(out, "styles.css"), `/* ${manifest.name}: built by scripts/build-templates.mjs from template-src/. Edit the sources, not this file. */\n${base.css}\n/* ---- ${manifest.name} design ---- */\n${read("designs", id, "design.css")}\n${base.kinds}`);
  writeFileSync(path.join(out, "effects.js"), base.effects);
  writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  // the materials this design uses (a list in designs/<id>/textures.txt) are copied into its assets
  const list = path.join(src, "designs", id, "textures.txt");
  if (existsSync(list)) {
    mkdirSync(path.join(out, "assets"), { recursive: true });
    for (const name of readFileSync(list, "utf8").split(/\s+/).filter(Boolean)) copyFileSync(path.join(src, "textures", `${name}.webp`), path.join(out, "assets", `${name}.webp`));
  }
  // a design's own artwork (designs/<id>/art/*) is copied into its assets as it is
  const art = path.join(src, "designs", id, "art");
  if (existsSync(art)) {
    mkdirSync(path.join(out, "assets"), { recursive: true });
    for (const name of readdirSync(art)) copyFileSync(path.join(art, name), path.join(out, "assets", name));
  }
  console.log(`built templates/${id}`);
}
