"use client";

import { useEffect, useRef, useState } from "react";

const WIDTH = 400;
const HEIGHT = 500;

/**
 * A live invitation in one colour look, shrunk to fit its box. It is the real template filled with sample names, so
 * the colours shown are the colours a host gets. `offset` starts the view that many pixels (at 400 wide) down the
 * invitation. `src` shows a different page, such as a host's own draft. The frame ignores the pointer, so a link around it still works.
 */
export function LookFrame({ template, color, title, offset = 0, src }: { template: string; color: string; title: string; offset?: number; src?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.7);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / WIDTH);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={box} className="relative w-full overflow-hidden bg-surface" style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}>
      <iframe
        src={src ?? `/preview/${template}?bride=Meera&groom=Dev&date=2027-02-13&color=${color}`}
        title={title}
        tabIndex={-1}
        loading="lazy"
        className="pointer-events-none absolute left-0 border-0"
        style={{ width: WIDTH, height: HEIGHT, top: 0, transform: `scale(${scale})`, transformOrigin: "0 0" }}
        onLoad={(e) => {
          // the preview is on this site, so its page can be scrolled to the part being shown; it is set again a moment
          // later because the page's own script may still be settling when it first loads
          const win = e.currentTarget.contentWindow;
          const go = () => {
            try {
              win?.scrollTo({ top: offset, behavior: "instant" });
            } catch {
              /* a frame that cannot be scrolled shows the top, which is still the invitation */
            }
          };
          go();
          window.setTimeout(go, 400);
        }}
      />
    </div>
  );
}
