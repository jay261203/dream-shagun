import Image from "next/image";
import Link from "next/link";

import { OPENING_LABELS } from "@/lib/preview-bus";
import { LANGUAGE_LABELS, TRADITION_LABELS, listTemplates, type TemplateSummary } from "@/lib/templates/list";

/** How a design's `style` reads on its card. */
const STYLE_LABELS: Record<string, string> = {
  warm: "Warm and photographic",
  modern: "Modern and minimal",
  traditional: "Traditional, red and gold",
  botanical: "Soft and botanical",
  geometric: "Geometric, deep colours",
  stationery: "Paper stationery",
  cinematic: "Cinematic and theatrical",
  palace: "Palace-inspired",
};

/** The pictures of a design are stills made from the real template by scripts/make-previews.mjs. */
const cover = (t: TemplateSummary) => `/previews/${t.id}-cover.webp`;

/**
 * One card for each design: its cover, what it is, how it opens and the colours it comes in. A colour is a look of the
 * same design, not another design, and the card says so. Read from the templates themselves so it never disagrees
 * with the product. Every card has the same parts, so a row of them lines up whatever the design.
 */
export async function DesignGrid({ limit }: { limit?: number }) {
  const templates = (await listTemplates()).slice(0, limit);
  return (
    <ul className="mt-10 flex flex-wrap justify-center gap-6">
      {templates.map((t) => (
        <li key={t.id} className="group flex w-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-16px_rgba(30,40,30,.35)] sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]">
          <Link href={`/templates/${t.id}`} className="relative block aspect-[4/5] overflow-hidden bg-surface" aria-label={`Personalize ${t.name}`}>
            <Image src={cover(t)} alt={`The cover of the ${t.name} wedding invitation for Meera and Dev`} width={780} height={1280} loading="lazy" sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 100vw" className="absolute inset-0 h-full w-full object-cover object-[50%_30%] transition duration-500 group-hover:scale-[1.025]" />
          </Link>
          <div className="flex flex-1 flex-col gap-5 p-6">
            <div>
              <h3 className="font-display text-[26px] leading-tight">{t.name}</h3>
              <p className="mt-1 text-[15px] text-muted">{STYLE_LABELS[t.style] ?? t.style}</p>
            </div>
            <ul className="flex flex-wrap gap-2 text-[13px]">
              {t.opening ? <li className="rounded-full bg-accent px-3 py-1 font-medium text-white">Opens with {(OPENING_LABELS[t.opening] ?? t.opening).toLowerCase()}</li> : null}
              <li className="rounded-full border border-line px-3 py-1 text-muted">{t.tradition.map((x) => TRADITION_LABELS[x] ?? x).join(", ")}</li>
              <li className="rounded-full border border-line px-3 py-1 text-muted">{t.languages.map((x) => LANGUAGE_LABELS[x] ?? x).join(" and ")}</li>
            </ul>
            <div className="flex items-center gap-3 text-[14px] text-muted">
              <ul className="flex -space-x-1.5" aria-hidden="true">
                {t.colors.map((c) => (
                  <li key={c.id} className="size-5 rounded-full border-2 border-white ring-1 ring-line" style={{ background: c.color }} />
                ))}
              </ul>
              <span>{t.colors.length === 1 ? t.colors[0].name : `${t.colors.map((c) => c.name).join(", ")}`}</span>
            </div>
            <Link href={`/templates/${t.id}`} className="mt-auto inline-flex min-h-12 items-center justify-center rounded-lg bg-accent px-5 font-medium text-white transition hover:-translate-y-px hover:bg-accent-dark active:translate-y-px">
              Personalize this design
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
