import { describe, expect, it } from "vitest";

import { matchReplies, phoneKey, reminderMessage, whatsappNumber } from "./guest-list";

const person = (id: string, name: string, phone: string | null = null) => ({ id, name, phone, household: null });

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

describe("matchReplies", () => {
  it("matches by phone or by name, and counts replies from people not on the list", () => {
    const list = [person("1", "Mehta family", "98765 43210"), person("2", "Reddy uncle"), person("3", "Joshi aunty", "91234 56789"), person("4", "Patel")];
    const guests = [
      { name: "Mehta Parivar", phone: "+91 98765 43210" }, // same phone, different name
      { name: "  reddy   UNCLE ", phone: null }, // same name, tidied
      { name: "Someone new", phone: null },
    ];
    const { replied, offList } = matchReplies(list, guests);
    expect([...replied].sort()).toEqual(["1", "2"]);
    expect(offList).toBe(1);
  });
  it("is empty for an empty list", () => {
    expect(matchReplies([], [{ name: "x", phone: null }])).toEqual({ replied: new Set(), offList: 1 });
  });
});

describe("reminderMessage", () => {
  it("has the names and the link only", () => {
    expect(reminderMessage("Asha", "Meera and Dev", "https://x.example/w/a")).toBe("Hi Asha, a reminder about the wedding of Meera and Dev. Please reply to the invitation here: https://x.example/w/a");
  });
});
