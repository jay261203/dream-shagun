export type ReplyEvent = { id: string; name: string };
export type ReplyGuest = { id: string; display_name: string; phone: string | null; created_at: string };
export type ReplyRow = { guest_id: string; event_id: string; response: "yes" | "maybe" | "no"; party_size: number; food_choice: string | null; allergies: string | null };

export type EventCount = { event: ReplyEvent; coming: number; maybe: number; notComing: number };
export type GuestReply = { guest: ReplyGuest; answers: { event: ReplyEvent; response: ReplyRow["response"]; party_size: number }[]; food: string | null; allergies: string | null };

const FOOD: Record<string, string> = { veg: "Vegetarian", jain: "Jain", other: "Other" };
export const foodLabel = (food: string | null): string | null => (food ? (FOOD[food] ?? null) : null);

/** People per event: "coming" and "maybe" add up each guest's party size, "not coming" counts guests who declined. */
export function countsByEvent(events: ReplyEvent[], rows: ReplyRow[]): EventCount[] {
  return events.map((event) => {
    const mine = rows.filter((r) => r.event_id === event.id);
    return {
      event,
      coming: mine.filter((r) => r.response === "yes").reduce((sum, r) => sum + r.party_size, 0),
      maybe: mine.filter((r) => r.response === "maybe").reduce((sum, r) => sum + r.party_size, 0),
      notComing: mine.filter((r) => r.response === "no").length,
    };
  });
}

/** One entry per guest, newest first, with their answers in the order of the events. */
export function repliesByGuest(events: ReplyEvent[], guests: ReplyGuest[], rows: ReplyRow[]): GuestReply[] {
  return [...guests]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((guest) => {
      const mine = rows.filter((r) => r.guest_id === guest.id);
      return {
        guest,
        answers: events.flatMap((event) => {
          const row = mine.find((r) => r.event_id === event.id);
          return row ? [{ event, response: row.response, party_size: row.party_size }] : [];
        }),
        food: mine.find((r) => r.food_choice)?.food_choice ?? null,
        allergies: mine.find((r) => r.allergies)?.allergies ?? null,
      };
    });
}

export function answerLabel(a: { response: ReplyRow["response"]; party_size: number }): string {
  if (a.response === "no") return "Not coming";
  return `${a.response === "yes" ? "Coming" : "Maybe"}, ${a.party_size} ${a.party_size === 1 ? "person" : "people"}`;
}

export type MealSplit = { veg: number; jain: number; other: number; unspecified: number };
export type AllergyNote = { guest: string; people: number; text: string; response: "yes" | "maybe" };
export type CateringEvent = { event: ReplyEvent; coming: number; maybe: number; notComing: number; meals: MealSplit; allergies: AllergyNote[] };

/**
 * What a caterer needs for each event, from the replies only (nothing is guessed): people coming, maybe and not coming; how
 * the people who are coming split by meal (a guest's food choice applies to their whole party; no choice counts as
 * "not said"); and every allergy a guest wrote, with their name. Maybe guests are counted apart and never in the meals.
 */
export function cateringSummary(events: ReplyEvent[], guests: ReplyGuest[], rows: ReplyRow[]): CateringEvent[] {
  const nameOf = new Map(guests.map((g) => [g.id, g.display_name]));
  return events.map((event) => {
    const mine = rows.filter((r) => r.event_id === event.id && nameOf.has(r.guest_id));
    const meals: MealSplit = { veg: 0, jain: 0, other: 0, unspecified: 0 };
    for (const r of mine) {
      if (r.response !== "yes") continue;
      const key = r.food_choice === "veg" || r.food_choice === "jain" || r.food_choice === "other" ? r.food_choice : "unspecified";
      meals[key] += r.party_size;
    }
    const allergies = mine
      .filter((r) => r.response !== "no" && r.allergies && r.allergies.trim())
      .map((r) => ({ guest: nameOf.get(r.guest_id) ?? "", people: r.party_size, text: (r.allergies ?? "").trim(), response: r.response as "yes" | "maybe" }))
      .sort((a, b) => a.guest.localeCompare(b.guest));
    return {
      event,
      coming: mine.filter((r) => r.response === "yes").reduce((s, r) => s + r.party_size, 0),
      maybe: mine.filter((r) => r.response === "maybe").reduce((s, r) => s + r.party_size, 0),
      notComing: mine.filter((r) => r.response === "no").length,
      meals,
      allergies,
    };
  });
}

/** The same summary as plain text, to paste into WhatsApp or an email to the caterer. */
export function cateringText(title: string, summary: CateringEvent[]): string {
  const lines = [`Guest numbers for ${title}`, ""];
  for (const c of summary) {
    lines.push(`${c.event.name}: ${c.coming} coming${c.maybe ? `, ${c.maybe} maybe` : ""}${c.notComing ? `, ${c.notComing} not coming` : ""}`);
    lines.push(`  Meals (coming): vegetarian ${c.meals.veg}, Jain ${c.meals.jain}, other ${c.meals.other}${c.meals.unspecified ? `, not said ${c.meals.unspecified}` : ""}`);
    for (const a of c.allergies) lines.push(`  Allergy: ${a.guest} (${a.people}${a.response === "maybe" ? ", maybe" : ""}): ${a.text}`);
    lines.push("");
  }
  return lines.join("\n").trimEnd();
}
