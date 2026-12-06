import { describe, expect, it } from "vitest";

import { phoneKey, reconcile, reminderMessage, whatsappNumber } from "./guest-list";

const person = (id: string, name: string, phone: string | null = null, guest_id: string | null = null) => ({ id, name, phone, household: null, guest_id });
const reply = (id: string, name: string, phone: string | null = null) => ({ id, name, phone });

describe("phoneKey", () => {
  it.each(["+91 98765 43210", "098765-43210", "9876543210", "(91) 98765 43210"])("treats %s as one number", (p) => {
    expect(phoneKey(p)).toBe("9876543210");
  });
  it.each([null, "", "123", "abc"])("gives nothing for %j", (p) => expect(phoneKey(p)).toBeNull());
});

describe("whatsappNumber", () => {
  it("adds India's code to a 10-digit number and keeps a full one", () => {
    expect(whatsappNumber("98765 43210")).toBe("919876543210");
    expect(whatsappNumber("+44 7700 900123")).toBe("447700900123");
    expect(whatsappNumber("098765 43210")).toBe("919876543210");
    expect(whatsappNumber("12")).toBeNull();
  });
});

describe("reconcile", () => {
  it("matches by phone, then by name, when it is one person and one reply", () => {
    const list = [person("1", "Mehta family", "98765 43210"), person("2", "Reddy uncle"), person("3", "Joshi aunty", "91234 56789"), person("4", "Patel")];
    const guests = [reply("a", "Mehta Parivar", "+91 98765 43210"), reply("b", "  reddy   UNCLE "), reply("c", "Someone new")];
    const r = reconcile(list, guests);
    expect([...r.matched].map(([i, m]) => `${i}:${m.guestId}:${m.how}`).sort()).toEqual(["1:a:phone", "2:b:name"]);
    expect(r.awaiting.map((i) => i.id)).toEqual(["3", "4"]);
    expect(r.unmatched.map((u) => u.guest.id)).toEqual(["c"]);
  });

  it("never merges people who share a name: both stay open for the host to confirm", () => {
    const list = [person("1", "Mehta"), person("2", "Mehta")];
    const r = reconcile(list, [reply("a", "Mehta")]);
    expect(r.matched.size).toBe(0);
    expect(r.awaiting).toHaveLength(2);
    expect(r.unmatched[0].guest.id).toBe("a");
    expect(r.unmatched[0].candidates.map((c) => c.id)).toEqual(["1", "2"]);
  });

  it("does not match two replies with the same name to one person", () => {
    const r = reconcile([person("1", "Mehta")], [reply("a", "Mehta"), reply("b", "Mehta")]);
    expect(r.matched.size).toBe(0);
    expect(r.unmatched).toHaveLength(2);
  });

  it("does not match through a phone number shared by several people", () => {
    const r = reconcile([person("1", "Asha", "98765 43210"), person("2", "Ravi", "98765 43210")], [reply("a", "Someone", "98765 43210")]);
    expect(r.matched.size).toBe(0);
    expect(r.unmatched[0].candidates).toHaveLength(2);
  });

  it("uses the host's confirmed link first, and lets it settle the rest", () => {
    const list = [person("1", "Mehta", null, "b"), person("2", "Mehta")];
    const r = reconcile(list, [reply("a", "Mehta"), reply("b", "Mehta")]);
    expect(r.matched.get("1")).toEqual({ guestId: "b", how: "confirmed" });
    expect(r.matched.get("2")).toEqual({ guestId: "a", how: "name" });
    expect(r.unmatched).toHaveLength(0);
  });

  it("ignores a confirmed link to a reply that no longer exists", () => {
    const r = reconcile([person("1", "Asha", null, "gone")], []);
    expect(r.awaiting.map((i) => i.id)).toEqual(["1"]);
  });

  it("is empty for an empty list", () => {
    const r = reconcile([], [reply("a", "x")]);
    expect(r.unmatched).toHaveLength(1);
    expect(r.matched.size).toBe(0);
  });
});

describe("reminderMessage", () => {
  it("has the names and the link only", () => {
    expect(reminderMessage("Asha", "Meera and Dev", "https://x.example/w/a")).toBe("Hi Asha, a reminder about the wedding of Meera and Dev. Please reply to the invitation here: https://x.example/w/a");
  });
});
