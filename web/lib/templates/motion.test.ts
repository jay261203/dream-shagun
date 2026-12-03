import { describe, expect, it } from "vitest";

import { resolveMotion } from "./motion";
import type { Manifest } from "./types";

const manifest = { motion: { openings: ["envelope"], effects: ["petals", "confetti", "none"], defaults: { opening: "envelope", effect: "petals" } } } as unknown as Manifest;

describe("resolveMotion", () => {
  it("uses the template's defaults when nothing was chosen", () => {
    expect(resolveMotion(manifest, {})).toEqual({ opening: "envelope", effect: "petals", intensity: "full" });
    expect(resolveMotion(manifest, { opening_style: "default", bg_effect: "default" })).toEqual({ opening: "envelope", effect: "petals", intensity: "full" });
  });
  it("uses a supported choice", () => {
    expect(resolveMotion(manifest, { bg_effect: "confetti", motion_intensity: "soft" })).toEqual({ opening: "envelope", effect: "confetti", intensity: "soft" });
    expect(resolveMotion(manifest, { bg_effect: "none" })?.effect).toBe("none");
  });
  it("never draws an unsupported combination: it falls back to the default", () => {
    expect(resolveMotion(manifest, { opening_style: "curtain", bg_effect: "snow" })).toEqual({ opening: "envelope", effect: "petals", intensity: "full" });
  });
  it("turns the opening off", () => {
    expect(resolveMotion(manifest, { opening_enabled: false })?.opening).toBe("none");
  });
  it("is null for a template with no motion settings", () => {
    expect(resolveMotion({} as Manifest, { opening_enabled: false })).toBeNull();
  });
});
