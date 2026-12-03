import Image from "next/image";
import Link from "next/link";

import { COLOUR_LOOKS, COVER, ButtonLink } from "@/components/home/ui";
import { LANGUAGE_LABELS, TRADITION_LABELS, listTemplates } from "@/lib/templates/list";

/** The one design there is, with the colours it comes in. Read from the template itself, so it never disagrees with the product. */
export async function DesignCard() {
  const templates = await listTemplates();
  return (
    <ul className="mt-10 grid gap-6">
      {templates.map((t) => (
        <li key={t.id} className="grid overflow-hidden rounded-2xl border border-line bg-white md:grid-cols-12">
          <Link href={`/templates/${t.id}`} className="group relative block aspect-[4/5] overflow-hidden bg-surface md:col-span-4 md:aspect-auto" aria-label={`Personalize ${t.name}`}>
            <Image src={COVER.src} alt={COVER.alt} width={COVER.width} height={COVER.height} loading="lazy" sizes="(min-width: 768px) 30vw, 100vw" className="absolute inset-0 h-full w-full object-cover object-[50%_35%] transition duration-500 group-hover:scale-[1.02]" />
          </Link>
          <div className="flex flex-col justify-between gap-8 p-5 sm:p-8 md:col-span-8">
            <div>
              <h3 className="font-display text-3xl">{t.name}</h3>
              <p className="mt-1 text-[15px] text-muted">
                Wedding · {t.tradition.map((x) => TRADITION_LABELS[x] ?? x).join(", ")} · {t.languages.map((x) => LANGUAGE_LABELS[x] ?? x).join(" and ")}
              </p>
              <p className="mt-5 text-base">One design, {t.colors.length} colours. Pick the one that suits your celebration:</p>
              <ul className="mt-4 grid max-w-[640px] grid-cols-3 gap-3">
                {COLOUR_LOOKS.filter((l) => t.colors.some((c) => c.id === l.id)).map((l) => (
                  <li key={l.id}>
                    <div className="overflow-hidden rounded-lg border border-line bg-surface">
                      <Image src={l.img} alt={l.alt} width={780} height={1000} loading="lazy" sizes="(min-width: 768px) 14vw, 30vw" className="block aspect-[4/5] w-full object-cover object-top" />
                    </div>
                    <p className="mt-2 flex items-center gap-2 text-[15px]">
                      <span aria-hidden="true" className="size-3 rounded-full" style={{ background: t.colors.find((c) => c.id === l.id)?.color }} />
                      {l.name}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <ButtonLink href={`/templates/${t.id}`}>Personalize this design</ButtonLink>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
