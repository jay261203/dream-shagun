"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";

export type CardColor = { id: string; name: string; color: string; image: string | null };
type Props = { headingLevel?: 2 | 3; id: string; name: string; style: string; opening: string | null; languages: string; cover: string; colors: CardColor[] };

/**
 * One design in the gallery. The picture follows the colour chosen when that colour has its own picture; a colour
 * without one keeps the cover and is still listed. Preview opens the real invitation with sample names (where its
 * opening animation can be tried); Personalize starts the try-it flow.
 */
export function DesignCard({ headingLevel = 3, id, name, style, opening, languages, cover, colors }: Props) {
  const [pick, setPick] = useState(colors[0]?.id ?? "");
  const group = useId();
  const Heading = `h${headingLevel}` as const;
  const chosen = colors.find((c) => c.id === pick);
  // the first colour is the one the cover is made in
  const personalizeHref = chosen && chosen !== colors[0] ? `/templates/${id}?color=${chosen.id}` : `/templates/${id}`;
  const picture = chosen && chosen !== colors[0] && chosen.image ? chosen.image : cover;

  return (
    <li className="group flex w-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-16px_rgba(30,40,30,.35)] sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]">
      <Link href={personalizeHref} className="relative block aspect-[4/5] overflow-hidden bg-surface" aria-label={`Personalize ${name}`}>
        <Image src={picture} alt={`The ${name} wedding invitation for Meera and Dev${chosen && chosen !== colors[0] ? ` in ${chosen.name}` : ""}`} width={780} height={1280} loading="lazy" sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 100vw" className="absolute inset-0 h-full w-full object-cover object-[50%_30%] transition duration-500 group-hover:scale-[1.025]" />
        {opening ? <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 text-[13px] font-medium text-white">Opens with {opening.toLowerCase()}</span> : null}
      </Link>
      <div className="flex flex-1 flex-col gap-4 p-6">
        <div>
          <Heading className="font-display text-[26px] leading-tight">{name}</Heading>
          <p className="mt-1 text-[15px] text-muted">{style} · {languages}</p>
        </div>
        <div role="radiogroup" aria-label={`${name} colours`} className="flex flex-wrap items-center gap-1">
          {colors.map((c) => (
            <button key={c.id} type="button" role="radio" aria-checked={pick === c.id} aria-label={c.name} id={`${group}-${c.id}`} onClick={() => setPick(c.id)} className="flex size-11 items-center justify-center rounded-full">
              <span className={`size-6 rounded-full border-2 border-white ring-1 ${pick === c.id ? "ring-2 ring-ink" : "ring-line"}`} style={{ background: c.color }} />
            </button>
          ))}
          <span className="ml-1 text-[14px] text-muted">{chosen?.name}</span>
        </div>
        <div className="mt-auto grid grid-cols-2 gap-2">
          <a href={`/preview/${id}?bride=Meera&groom=Dev&music=0${chosen ? `&color=${chosen.id}` : ""}`} target="_blank" rel="noopener" className="inline-flex min-h-12 items-center justify-center rounded-lg border border-accent px-4 font-medium text-accent transition hover:-translate-y-px hover:bg-sage active:translate-y-px">
            Preview
          </a>
          <Link href={personalizeHref} className="inline-flex min-h-12 items-center justify-center rounded-lg bg-accent px-4 font-medium text-white transition hover:-translate-y-px hover:bg-accent-dark active:translate-y-px">
            Personalize
          </Link>
        </div>
      </div>
    </li>
  );
}
