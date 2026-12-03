/** Editors tell the preview pane that something was saved, so it redraws. No data travels: the preview reads the saved wedding. */
export const PREVIEW_EVENT = "editor:saved";

export function notifyPreview(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(PREVIEW_EVENT));
}

/** "Replay opening": the preview starts again from the cover, so the host sees what a guest sees first. */
export const REPLAY_EVENT = "editor:replay";

export function replayPreview(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(REPLAY_EVENT));
}

/** What the editor calls the openings and effects a template can declare. */
export const OPENING_LABELS: Record<string, string> = { envelope: "Wax-sealed envelope", curtain: "Velvet curtains", doors: "Palace doors" };
export const EFFECT_LABELS: Record<string, string> = { petals: "Floating petals", confetti: "Confetti burst", none: "No effect" };
