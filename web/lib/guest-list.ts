/* The host's guest list (DS-43) and who on it has replied. A reply is made by a guest typing their own name (and,
   optionally, a phone). See `reconcile` for exactly when a reply counts as one of the people on the list. It runs on the
   page from rows the host may already read; nothing is sent anywhere. */

export type Invitee = { id: string; name: string; phone: string | null; household: string | null; guest_id: string | null };
export type RepliedGuest = { id: string; name: string; phone: string | null };

/** Digits only, no leading zero or country code, so "+91 98765 43210", "098765-43210" and "9876543210" are one number. */
export function phoneKey(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 6) return null;
  return digits.slice(-10);
}

/** The number for a wa.me link. A 10-digit number is taken as Indian (the product is India-first); a longer one already has its country code. */
export function whatsappNumber(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length < 6) return null;
  return digits.length === 10 ? `91${digits}` : digits;
}

const nameKey = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

export type Reconciled = {
  /** invitee id -> the reply that is that person, and how we know */
  matched: Map<string, { guestId: string; how: "confirmed" | "phone" | "name" }>;
  /** people on the list with no reply yet */
  awaiting: Invitee[];
  /** replies that are not matched to anyone on the list, each with the people it might be (same phone or same name) */
  unmatched: { guest: RepliedGuest; candidates: Invitee[] }[];
};

/**
 * Who on the list has replied. Names are not unique ("Mehta" twice), so a match is made only when it cannot be wrong:
 *   1. the host confirmed it (`guest_id`);
 *   2. exactly one person and exactly one reply share a phone number;
 *   3. exactly one person and exactly one reply share a name.
 * Anything else stays unmatched, with the possible people listed, for the host to confirm. Nothing is merged for them.
 */
export function reconcile(invitees: Invitee[], guests: RepliedGuest[]): Reconciled {
  const matched: Reconciled["matched"] = new Map();
  const guestById = new Map(guests.map((g) => [g.id, g]));
  const usedGuests = new Set<string>();

  for (const i of invitees) {
    if (i.guest_id && guestById.has(i.guest_id) && !usedGuests.has(i.guest_id)) {
      matched.set(i.id, { guestId: i.guest_id, how: "confirmed" });
      usedGuests.add(i.guest_id);
    }
  }

  const pass = (key: (x: { name: string; phone: string | null }) => string | null, how: "phone" | "name") => {
    const people = invitees.filter((i) => !matched.has(i.id));
    const replies = guests.filter((g) => !usedGuests.has(g.id));
    const byKey = <T extends { name: string; phone: string | null }>(items: T[]) => {
      const m = new Map<string, T[]>();
      for (const item of items) {
        const k = key(item);
        if (k) m.set(k, [...(m.get(k) ?? []), item]);
      }
      return m;
    };
    const p = byKey(people);
    const r = byKey(replies);
    for (const [k, ps] of p) {
      const rs = r.get(k);
      if (ps.length === 1 && rs?.length === 1) {
        matched.set(ps[0].id, { guestId: rs[0].id, how });
        usedGuests.add(rs[0].id);
      }
    }
  };
  pass((x) => phoneKey(x.phone), "phone");
  pass((x) => nameKey(x.name) || null, "name");

  const awaiting = invitees.filter((i) => !matched.has(i.id));
  const unmatched = guests
    .filter((g) => !usedGuests.has(g.id))
    .map((guest) => {
      const gp = phoneKey(guest.phone);
      const gn = nameKey(guest.name);
      return { guest, candidates: awaiting.filter((i) => (gp && phoneKey(i.phone) === gp) || nameKey(i.name) === gn) };
    });
  return { matched, awaiting, unmatched };
}

/** The message a reminder opens in WhatsApp. Names and the link only. */
export function reminderMessage(invitee: string, couple: string, url: string): string {
  return `Hi ${invitee}, a reminder about the wedding of ${couple}. Please reply to the invitation here: ${url}`;
}
