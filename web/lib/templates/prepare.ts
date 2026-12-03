import type { WeddingData } from "./types";
import { brand } from "@/lib/brand";

const ZONE = "Asia/Kolkata";

/** Only web links pass. Everything else (javascript:, data:, empty) becomes null. */
export function safeUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const u = new URL(value.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function dateOnly(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) : null;
}

function longDate(value: string | null): string | null {
  if (!value) return null;
  const d = dateOnly(value);
  if (!d) return null;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);
}

function monthYear(value: string | null): string | null {
  if (!value) return null;
  const d = dateOnly(value);
  if (!d) return null;
  return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(d);
}

function instantParts(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { day_name: null, date_long: null, time: null, iso: null };
  const f = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: ZONE, ...opts }).format(d);
  return {
    day_name: f({ weekday: "long" }),
    date_long: f({ day: "numeric", month: "long", year: "numeric" }),
    time: f({ hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase(),
    iso: d.toISOString(),
  };
}

export type View = ReturnType<typeof prepare>;

/** Everything a template may print, already formatted and cleaned. Templates never format or filter. */
export function prepare(data: WeddingData) {
  const events = [...data.events]
    .sort((a, b) => a.sort_order - b.sort_order || a.starts_at.localeCompare(b.starts_at))
    .map((e) => {
      const map_url = safeUrl(e.map_url);
      const calendar_url = e.id ? `/w/${encodeURIComponent(data.slug)}/calendar/${encodeURIComponent(e.id)}` : null;
      return { ...e, ...instantParts(e.starts_at), map_url, has_map: map_url !== null, calendar_url, has_calendar: calendar_url !== null };
    });
  const moments = [...data.moments]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((m) => ({ ...m, date_label: monthYear(m.happened_on), photo_url: safeUrl(m.photo_url) }));

  // The countdown goes to the earliest event, whatever order the family put them in.
  const dated = events.filter((e) => e.iso);
  const firstEvent = dated.reduce<(typeof dated)[number] | undefined>((a, e) => (!a || (e.iso as string) < (a.iso as string) ? e : a), undefined);
  const title = `${data.bride_name} & ${data.groom_name}`;
  // Two letters for a wax seal or a monogram: the first letter of each name.
  const initial = (name: string) => (Array.from(name.trim())[0] ?? "").toUpperCase();
  const monogram = `${initial(data.bride_name)}${initial(data.groom_name)}`;
  const date_long = longDate(data.wedding_date) ?? firstEvent?.date_long ?? null;

  // Everything the reply form needs, as one piece of text for the page to hand to its script.
  const rsvp_config = JSON.stringify({
    slug: data.slug,
    deadline: data.rsvp_deadline,
    deadline_label: longDate(data.rsvp_deadline),
    events: events.map((e) => ({ id: e.id ?? null, name: e.name, date: e.date_long })),
  });

  // What the guestbook form needs. `preview` is true when the page is a preview with no saved events, so it shows but cannot send.
  const guestbook_config = JSON.stringify({ slug: data.slug, preview: events.some((e) => !e.id) });

  // The small "gift" link. A preview has no saved events and the gift page of an unpublished invitation does not exist, so there it points nowhere.
  const preview = events.some((e) => !e.id);
  const gift_url = (data.gift_mode ?? "link") === "link" ? (preview ? "#" : `/w/${encodeURIComponent(data.slug)}/gift`) : null;

  return {
    brand_name: brand.name,
    slug: data.slug,
    bride_name: data.bride_name,
    groom_name: data.groom_name,
    title,
    monogram,
    bride_initial: initial(data.bride_name),
    groom_initial: initial(data.groom_name),
    story: data.story,
    date_long,
    cover_photo_url: safeUrl(data.cover_photo_url),
    music_url: safeUrl(data.music_url),
    rsvp_deadline_long: longDate(data.rsvp_deadline),
    blessings_enabled: data.blessings_enabled,
    first_event_iso: firstEvent?.iso ?? null,
    rsvp_config,
    guestbook_config,
    gift_url,
    events,
    moments,
    has_events: events.length > 0,
    has_moments: moments.length > 0,
  };
}
