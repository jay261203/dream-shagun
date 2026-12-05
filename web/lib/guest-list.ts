/* The host's guest list (DS-43) and who on it has replied. A reply is made by a guest typing their own name (and,
   optionally, a phone), so a person on the list counts as replied when a reply has the same phone number or the same
   name. Matching is done here, on the page, from rows the host may already read; nothing is sent anywhere. */

export type Invitee = { id: string; name: string; phone: string | null; household: string | null };
export type RepliedGuest = { name: string; phone: string | null };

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

/** Which invitees have replied, plus how many replies came from people who are not on the list. */
export function matchReplies(invitees: Invitee[], guests: RepliedGuest[]): { replied: Set<string>; offList: number } {
  const phones = new Set(guests.map((g) => phoneKey(g.phone)).filter((k): k is string => k !== null));
  const names = new Set(guests.map((g) => nameKey(g.name)));
  const replied = new Set<string>();
  const usedPhones = new Set<string>();
  const usedNames = new Set<string>();
  for (const i of invitees) {
    const p = phoneKey(i.phone);
    const n = nameKey(i.name);
    if ((p && phones.has(p)) || names.has(n)) {
      replied.add(i.id);
      if (p && phones.has(p)) usedPhones.add(p);
      if (names.has(n)) usedNames.add(n);
    }
  }
  const offList = guests.filter((g) => {
    const p = phoneKey(g.phone);
    return !(p && usedPhones.has(p)) && !usedNames.has(nameKey(g.name));
  }).length;
  return { replied, offList };
}

/** The message a reminder opens in WhatsApp. Names and the link only. */
export function reminderMessage(invitee: string, couple: string, url: string): string {
  return `Hi ${invitee}, a reminder about the wedding of ${couple}. Please reply to the invitation here: ${url}`;
}
