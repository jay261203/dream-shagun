"use client";

import Image from "next/image";
import { useRef, useState } from "react";

type Props = { id: string; name: string; cover: string; alt: string; width: number; height: number };

/**
 * One animated design in the home page hero. It starts as a still picture; nothing loads or plays until the visitor
 * presses "See it open", and it never plays music. The still is the cover of the same design, so there is no jump.
 */
export function HeroInvitation({ id, name, cover, alt, width, height }: Props) {
  const [live, setLive] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  /** The preview is on this same site, so once it has loaded the page can press its own open button for the visitor. */
  function opened() {
    try {
      frame.current?.contentDocument?.querySelector<HTMLElement>("[data-open]")?.click();
    } catch {
      /* if the page cannot be reached the visitor can press the design's own button */
    }
  }

  return (
    <div className="mx-auto w-full max-w-[300px] sm:mx-0">
      <div className="relative aspect-[780/1280] overflow-hidden rounded-2xl border border-line bg-surface">
        {live ? (
          <iframe ref={frame} onLoad={opened} title={`${name}: the invitation opening, with sample names`} src={`/preview/${id}?bride=Meera&groom=Dev&music=0`} className="absolute inset-0 h-full w-full border-0" />
        ) : (
          <Image src={cover} alt={alt} width={width} height={height} priority sizes="(min-width: 640px) 300px, 80vw" className="block h-full w-full object-cover" />
        )}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-[14px] text-muted">{name}, with sample names{live ? "" : ". No sound."}</p>
        <button type="button" onClick={() => setLive((v) => !v)} aria-pressed={live} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-accent px-4 text-[15px] font-medium text-accent transition hover:bg-sage">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>
          {live ? "Close" : "See it open"}
        </button>
      </div>
    </div>
  );
}
