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
const inside = (t: TemplateSummary, colour: string) => `/previews/${t.id}-${colour}-inside.webp`;

/**
 * One card for each design: its cover, what it is, and the colours it comes in. A colour is a look of the same design,
 * not another design, and the card says so. Read from the templates themselves so it never disagrees with the product.
 */
export async function DesignGrid({ limit }: { limit?: number }) {
  const templates = (await listTemplates()).slice(0, limit);
  return (
    <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {templates.map((t) => (
        <li key={t.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
          <Link href={`/templates/${t.id}`} className="group relative block aspect-[4/5] overflow-hidden bg-surface" aria-label={`Personalize ${t.name}`}>
            <Image src={cover(t)} alt={`The cover of the ${t.name} wedding invitation for Meera and Dev`} width={780} height={1280} loading="lazy" sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 100vw" className="absolute inset-0 h-full w-full object-cover object-[50%_30%] transition duration-500 group-hover:scale-[1.02]" />
          </Link>
          <div className="flex flex-1 flex-col gap-4 p-5">
            <div>
              <h3 className="font-display text-2xl">{t.name}</h3>
              <p className="mt-1 text-[15px] text-muted">{STYLE_LABELS[t.style] ?? t.style}</p>
              <p className="text-[15px] text-muted">
                Wedding · {t.tradition.map((x) => TRADITION_LABELS[x] ?? x).join(", ")} · {t.languages.map((x) => LANGUAGE_LABELS[x] ?? x).join(" and ")}
              </p>
              {t.opening ? <p className="text-[15px] text-muted">Opens with: {(OPENING_LABELS[t.opening] ?? t.opening).toLowerCase()}</p> : null}
            </div>
            <div>
              <p className="text-[14px] text-muted">{t.colors.length === 1 ? "The invitation, opened" : `One design, ${t.colors.length} colours`}</p>
              <ul className={`mt-2 grid gap-2 ${t.colors.length === 1 ? "grid-cols-1" : "grid-cols-3"}`}>
                {t.colors.map((c) => (
                  <li key={c.id}>
                    <div className="overflow-hidden rounded-md border border-line bg-surface">
                      <Image src={inside(t, c.id)} alt={`${t.name} in ${c.name}`} width={780} height={1280} loading="lazy" sizes={t.colors.length === 1 ? "(min-width: 1024px) 340px, 90vw" : "120px"} className={`block w-full object-cover ${t.colors.length === 1 ? "aspect-[16/10] object-[50%_38%]" : "aspect-[4/3] object-top"}`} />
                    </div>
                    <p className="mt-1.5 flex items-center gap-1.5 text-[13px]">
                      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
                      {c.name}
                    </p>
                  </li>
                ))}
              </ul>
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
