import type { Manifest, WeddingData } from "./types";

export type Motion = {
  /** The opening animation to run, or "none" when the host turned it off (or the template has none). */
  opening: string;
  /** The background effect, or "none". */
  effect: string;
  intensity: "soft" | "full";
};

/**
 * What the invitation's motion engine is told. The host's choices are used only where the template declares support for
 * them; anything else (an old setting, a template changed after the choice) falls back to the template's default, so an
 * unsupported combination can never be drawn. A template with no `motion` in its manifest has no engine settings.
 */
export function resolveMotion(manifest: Manifest, data: Pick<WeddingData, "opening_enabled" | "opening_style" | "bg_effect" | "motion_intensity">): Motion | null {
  const m = manifest.motion;
  if (!m) return null;
  const pick = (chosen: string | undefined, allowed: string[], fallback: string) => (chosen && chosen !== "default" && allowed.includes(chosen) ? chosen : fallback);
  return {
    opening: data.opening_enabled === false ? "none" : pick(data.opening_style, m.openings, m.defaults.opening),
    effect: pick(data.bg_effect, m.effects, m.defaults.effect),
    intensity: data.motion_intensity === "soft" ? "soft" : "full",
  };
}
