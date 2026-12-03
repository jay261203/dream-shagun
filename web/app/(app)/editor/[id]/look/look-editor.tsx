"use client";

import { useState } from "react";

import { SaveStatus } from "@/components/save-status";
import { EFFECT_LABELS, OPENING_LABELS, replayPreview } from "@/lib/preview-bus";
import { useAutosave } from "@/lib/use-autosave";

type Props = {
  weddingId: string;
  colors: { key: string; name: string; swatch: string[] }[];
  fonts: { key: string; name: string; heading: string; body: string }[];
  hasMusic: boolean;
  /** What the template's motion engine supports; null when the template has no motion settings. */
  motion: { openings: string[]; effects: string[]; defaults: { opening: string; effect: string } } | null;
  initial: { color: string; font: string; music: boolean; openingOn: boolean; opening: string; effect: string; intensity: "soft" | "full" };
};

/** Colour, font and music. Each choice saves at once and the preview redraws. */
export function LookEditor({ weddingId, colors, fonts, hasMusic, motion, initial }: Props) {
  const [color, setColor] = useState(initial.color);
  const [font, setFont] = useState(initial.font);
  const [music, setMusic] = useState(initial.music);
  const [openingOn, setOpeningOn] = useState(initial.openingOn);
  const [opening, setOpening] = useState(initial.opening === "default" && motion ? motion.defaults.opening : initial.opening);
  const [effect, setEffect] = useState(initial.effect === "default" && motion ? motion.defaults.effect : initial.effect);
  const [intensity, setIntensity] = useState(initial.intensity);
  const { save, state, savedAt, message } = useAutosave(weddingId, 150);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">Look, motion and music</h1>
        <p className="text-base text-muted">Pick what feels like the two of you. The preview changes as you choose.</p>
      </div>
      <SaveStatus state={state} savedAt={savedAt} message={message} />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-lg font-bold">Colours</legend>
        <div className="flex flex-wrap gap-3">
          {colors.map((c) => (
            <label key={c.key} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 ${color === c.key ? "border-ink ring-2 ring-ink" : "border-line hover:bg-surface"}`}>
              <input type="radio" name="color" value={c.key} checked={color === c.key} onChange={() => { setColor(c.key); save({ color_preset: c.key }); }} className="sr-only" />
              <span className="flex" aria-hidden="true">
                {c.swatch.map((hex, i) => (
                  <span key={i} className="-ml-1.5 size-6 rounded-full border border-white first:ml-0" style={{ background: hex }} />
                ))}
              </span>
              <span className="font-semibold">{c.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-lg font-bold">Fonts</legend>
        <div className="flex flex-wrap gap-3">
          {fonts.map((f) => (
            <label key={f.key} className={`flex min-h-12 min-w-44 cursor-pointer flex-col gap-0.5 rounded-2xl border px-4 py-3 ${font === f.key ? "border-ink ring-2 ring-ink" : "border-line hover:bg-surface"}`}>
              <input type="radio" name="font" value={f.key} checked={font === f.key} onChange={() => { setFont(f.key); save({ font_pair: f.key }); }} className="sr-only" />
              <span className="font-semibold">{f.name}</span>
              <span className="text-sm text-muted">{f.heading.split(",")[0].replace(/'/g, "")} and {f.body.split(",")[0].replace(/'/g, "")}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {motion ? (
        <section className="flex flex-col gap-5 rounded-[20px] border border-line p-5" aria-labelledby="motion-title">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h2 id="motion-title" className="text-lg font-bold">Opening and motion</h2>
              <p className="max-w-[52ch] text-[15px] text-muted">How the invitation opens for a guest. The opening takes about two seconds, guests can skip it, and anyone who has opened it before goes straight in.</p>
            </div>
            {openingOn ? (
              <button type="button" onClick={replayPreview} className="inline-flex min-h-11 items-center rounded-xl border border-ink px-5 text-[15px] font-semibold hover:bg-surface">
                Replay opening
              </button>
            ) : null}
          </div>

          <label className="flex cursor-pointer items-start justify-between gap-4">
            <span className="flex flex-col gap-1">
              <span className="font-semibold">Opening animation</span>
              <span className="text-[15px] text-muted">Off shows the invitation straight away.</span>
            </span>
            <input type="checkbox" role="switch" checked={openingOn} onChange={(e) => { setOpeningOn(e.target.checked); save({ opening_enabled: e.target.checked }); }} className="mt-1 size-6 shrink-0 accent-accent" />
          </label>

          {openingOn && motion.openings.length > 1 ? (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-semibold">Opening style</legend>
              <div className="flex flex-wrap gap-2">
                {motion.openings.map((o) => (
                  <label key={o} className={`flex min-h-12 cursor-pointer items-center rounded-2xl border px-4 py-3 ${opening === o ? "border-ink ring-2 ring-ink" : "border-line hover:bg-surface"}`}>
                    <input type="radio" name="opening" value={o} checked={opening === o} onChange={() => { setOpening(o); save({ opening_style: o }); }} className="sr-only" />
                    <span className="font-semibold">{OPENING_LABELS[o] ?? o}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          {motion.effects.length > 1 ? (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-semibold">Background effect</legend>
              <div className="flex flex-wrap gap-2">
                {motion.effects.map((f) => (
                  <label key={f} className={`flex min-h-12 cursor-pointer items-center rounded-2xl border px-4 py-3 ${effect === f ? "border-ink ring-2 ring-ink" : "border-line hover:bg-surface"}`}>
                    <input type="radio" name="effect" value={f} checked={effect === f} onChange={() => { setEffect(f); save({ bg_effect: f }); }} className="sr-only" />
                    <span className="font-semibold">{EFFECT_LABELS[f] ?? f}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 font-semibold">Animation intensity</legend>
            <div className="flex flex-wrap gap-2">
              {(["soft", "full"] as const).map((level) => (
                <label key={level} className={`flex min-h-12 cursor-pointer items-center rounded-2xl border px-4 py-3 ${intensity === level ? "border-ink ring-2 ring-ink" : "border-line hover:bg-surface"}`}>
                  <input type="radio" name="intensity" value={level} checked={intensity === level} onChange={() => { setIntensity(level); save({ motion_intensity: level }); }} className="sr-only" />
                  <span className="font-semibold">{level === "soft" ? "Soft" : "Full"}</span>
                </label>
              ))}
            </div>
            <p className="text-[15px] text-muted">Soft uses fewer petals and no scrolling drift. Guests whose phone asks for less motion always get a still invitation.</p>
          </fieldset>
        </section>
      ) : null}

      {hasMusic ? (
        <div className="rounded-[20px] border border-line p-5">
          <label className="flex cursor-pointer items-start justify-between gap-4">
            <span className="flex flex-col gap-1">
              <span className="text-lg font-bold">Music</span>
              <span className="text-[15px] text-muted">A soft tune guests can tap to play. It never starts by itself and stops when they leave the page.</span>
            </span>
            <input type="checkbox" role="switch" checked={music} onChange={(e) => { setMusic(e.target.checked); save({ music_enabled: e.target.checked }); }} className="mt-1 size-6 shrink-0 accent-accent" />
          </label>
        </div>
      ) : null}
    </div>
  );
}
