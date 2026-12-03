import { forwardToApi, isId, isSameOrigin, refuse } from "@/lib/api-bridge";
import { loadTemplate } from "@/lib/templates/load";
import { templateIdOf } from "@/lib/templates/wedding-template";
import { isValidTemplateId } from "@/lib/templates/validate";

const MAX_BODY = 20_000;
const DEFAULT_TEMPLATE = process.env.DEFAULT_TEMPLATE_ID ?? "marigold";

/** Change names, date, story, colours, fonts, music or sections. The API checks the person belongs to this wedding. */
export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isSameOrigin(request)) return refuse(403, "Not allowed");
  if (!isId(id)) return refuse(404, "Wedding not found");
  const body = await request.text();
  if (body.length > MAX_BODY) return refuse(413, "That is too much text");

  // Colour, font, opening and effect names must be ones this invitation's own template really has. The API only checks their shape.
  let parsed: { color_preset?: unknown; font_pair?: unknown; opening_style?: unknown; bg_effect?: unknown };
  try {
    parsed = JSON.parse(body);
  } catch {
    return refuse(422, "That was not understood");
  }
  if (parsed.color_preset !== undefined || parsed.font_pair !== undefined || parsed.opening_style !== undefined || parsed.bg_effect !== undefined) {
    const manifest = await manifestFor(id);
    if (parsed.color_preset !== undefined && !(typeof parsed.color_preset === "string" && Object.hasOwn(manifest.colorPresets, parsed.color_preset))) return refuse(422, "Pick one of the colours shown");
    if (parsed.font_pair !== undefined && !(typeof parsed.font_pair === "string" && Object.hasOwn(manifest.fontPairs, parsed.font_pair))) return refuse(422, "Pick one of the fonts shown");
    const supports = (value: unknown, list: string[] | undefined) => typeof value === "string" && (value === "default" || (list ?? []).includes(value));
    if (parsed.opening_style !== undefined && !supports(parsed.opening_style, manifest.motion?.openings)) return refuse(422, "This design does not have that opening");
    if (parsed.bg_effect !== undefined && !supports(parsed.bg_effect, manifest.motion?.effects)) return refuse(422, "This design does not have that effect");
  }
  return forwardToApi(`/weddings/${id}/details`, { method: "PATCH", body });
}

/** The manifest of the invitation's own template, or of the default one when the invitation or its template cannot be found. */
async function manifestFor(weddingId: string) {
  const wanted = await templateIdOf(weddingId);
  if (wanted && isValidTemplateId(wanted)) {
    try {
      return (await loadTemplate(wanted)).manifest;
    } catch {
      /* an unknown template: fall back to the default one */
    }
  }
  return (await loadTemplate(DEFAULT_TEMPLATE)).manifest;
}
