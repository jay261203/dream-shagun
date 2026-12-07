import { existsSync } from "node:fs";
import path from "node:path";

import { DesignCard } from "@/components/home/design-card";

import { OPENING_LABELS } from "@/lib/preview-bus";
import { LANGUAGE_LABELS, listTemplates, type TemplateSummary } from "@/lib/templates/list";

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
 * One card for each design, read from the templates themselves so it never disagrees with the product. Rows start at
 * the left, so an unfinished last row does not float in the middle. A colour has its own picture only where one was made
 * (scripts/make-previews.mjs); the card checks which exist.
 */
export async function DesignGrid({ limit, headingLevel = 3 }: { limit?: number; headingLevel?: 2 | 3 }) {
  const templates = (await listTemplates()).slice(0, limit);
  const dir = path.join(process.cwd(), "public", "previews");
  return (
    <ul className="mt-10 flex flex-wrap justify-start gap-6">
      {templates.map((t) => (
        <DesignCard
          key={t.id}
          headingLevel={headingLevel}
          id={t.id}
          name={t.name}
          style={STYLE_LABELS[t.style] ?? t.style}
          opening={t.opening ? (OPENING_LABELS[t.opening] ?? t.opening) : null}
          languages={t.languages.map((x) => LANGUAGE_LABELS[x] ?? x).join(" and ")}
          cover={cover(t)}
          colors={t.colors.map((c) => ({ ...c, image: existsSync(path.join(dir, `${t.id}-${c.id}-inside.webp`)) ? `/previews/${t.id}-${c.id}-inside.webp` : null }))}
        />
      ))}
    </ul>
  );
}
