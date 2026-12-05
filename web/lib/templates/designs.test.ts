import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { loadTemplate, templatesDir } from "./load";
import { renderWedding } from "./render";
import { renderGiftPage } from "./render-gift";
import type { WeddingData } from "./types";

// The built wedding templates (made by scripts/build-templates.mjs from template-src/): each must be up to date with its
// sources, carry every hook the shared scripts and the app rely on, and render in every colour and font.
const repo = path.resolve(templatesDir(), "..");
const src = path.join(repo, "template-src");
const read = (...p: string[]) => readFileSync(path.join(...p), "utf8");
const designs = readdirSync(path.join(src, "designs"), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);

const wedding: WeddingData = {
  slug: "meera-and-dev", bride_name: "Meera", groom_name: "Dev", wedding_date: "2027-02-13", story: "We met in a library.", cover_photo_url: null,
  template_id: null, color_preset: null, font_pair: null, music_url: null, sections_enabled: ["cover", "couple", "journey", "events", "rsvp", "guestbook"],
  languages: ["en"], blessings_enabled: true, rsvp_deadline: null,
  events: [{ name: "Sangeet", starts_at: "2027-02-12T13:30:00Z", venue_name: "Vasant Lawns", venue_address: null, map_url: null, sort_order: 1, kind: "sangeet", dress_code: null, note: null }],
  moments: [{ title: "We met", happened_on: "2023-03-01", caption: null, photo_url: null, sort_order: 1 }],
};
const REQUIRED_VARS = ["--color-primary", "--color-primary-dark", "--color-accent", "--color-bg", "--color-surface", "--color-ink", "--color-muted", "--color-line"];

describe.each(designs)("the %s design", (id) => {
  it("is built from the current sources", () => {
    const out = path.join(templatesDir(), id);
    expect(read(out, "template.html")).toBe(read(src, "designs", id, "cover.html") + read(src, "base.sections.html"));
    expect(read(out, "styles.css")).toContain(read(src, "base.css"));
    expect(read(out, "styles.css")).toContain(read(src, "designs", id, "design.css"));
    expect(read(out, "styles.css")).toContain(read(src, "base.kinds.css"));
    expect(read(out, "effects.js")).toBe(read(src, "base.effects.js"));
  });

  it("has the hooks the app and the shared scripts need", async () => {
    const t = await loadTemplate(id);
    for (const hook of ["data-cover", "data-open", 'data-section="cover"', 'data-section="events"', 'data-slot="rsvp"', 'data-slot="guestbook"', 'data-slot="countdown"', "data-share", "{{gift_url}}", "data-music-button", "data-skip", "data-replay"]) {
      expect(t.html, hook).toContain(hook);
    }
    for (const cls of [".rsvp__event", ".gbook", ".gift__card", ".sharelink", ".music", ".sr-only", ".credits"]) expect(t.css, cls).toContain(cls);
    expect(t.hasEffects).toBe(true);
    // drawn designs have three colours; a design built on fixed photographic artwork has the one it was made in
    expect(Object.keys(t.manifest.colorPresets).length).toBeGreaterThanOrEqual(1);
    for (const [key, preset] of Object.entries(t.manifest.colorPresets)) for (const v of REQUIRED_VARS) expect(preset.vars[v], `${key} ${v}`).toBeTruthy();
    expect(t.manifest.licence).toMatch(/Own (design|layout)/);
    // a template that declares motion settings must give the editor something coherent to offer
    if (t.manifest.motion) {
      expect(t.html).toContain("data-opening-ms");
      expect(t.manifest.motion.effects).toContain("none");
      expect(t.manifest.motion.effects).toContain(t.manifest.motion.defaults.effect);
      expect(t.manifest.motion.openings).toContain(t.manifest.motion.defaults.opening);
    }
  });

  it("renders in every colour and font, with the names and no leftover template code", async () => {
    const t = await loadTemplate(id);
    for (const color of Object.keys(t.manifest.colorPresets)) {
      for (const font of Object.keys(t.manifest.fontPairs)) {
        const html = renderWedding(t, { ...wedding, color_preset: color, font_pair: font }, { origin: "https://gatherbell.example" });
        expect(html).toContain("Meera");
        expect(html).toContain("Dev");
        expect(html).toContain(`--color-primary:${t.manifest.colorPresets[color].vars["--color-primary"]}`);
        expect(html).not.toMatch(/\{\{|\}\}/);
        expect(html).not.toContain("<script src=\"http");
      }
    }
  });

  it("tells the motion engine what the host chose, and falls back to the template's defaults for anything unsupported", async () => {
    const t = await loadTemplate(id);
    const html = renderWedding(t, { ...wedding, opening_enabled: false, bg_effect: "snow", motion_intensity: "soft" }, { origin: "https://gatherbell.example" });
    if (t.manifest.motion) {
      expect(html).toContain('data-opening="none"');
      expect(html).toContain(`data-effect="${t.manifest.motion.defaults.effect}"`);
      expect(html).toContain('data-intensity="soft"');
    } else {
      expect(html).not.toMatch(/<body[^>]*data-opening=/);
    }
  });

  it("shows an uploaded cover photograph and credits nothing it does not use", async () => {
    const t = await loadTemplate(id);
    const html = renderWedding(t, { ...wedding, cover_photo_url: "https://photos.example/cover.jpg" }, { origin: "https://gatherbell.example" });
    expect(html).toContain('src="https://photos.example/cover.jpg"');
    expect(renderWedding(t, wedding, { origin: "https://gatherbell.example" })).not.toContain("Wikimedia");
  });

  it("draws the gift page in its own colours, with the pay link and no amount", async () => {
    const t = await loadTemplate(id);
    const side = { side: "bride" as const, host: "Meera", wish: "Bless our new home", upi_id: "meera@okhdfc", payee_name: "Meera Shah", link: "upi://pay?pa=meera@okhdfc&pn=Meera%20Shah&cu=INR" };
    const html = await renderGiftPage(t, wedding, { mode: "link", sides: [side] }, { origin: "https://gatherbell.example" });
    expect(html).toContain("Meera's side");
    expect(html).toContain("--color-primary:");
    expect(html).toContain("gift__card");
    expect(html).not.toContain("am=");
  });
});
