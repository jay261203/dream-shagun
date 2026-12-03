import { describe, expect, it } from "vitest";

import { answerLabel, cateringSummary, cateringText, countsByEvent, foodLabel, repliesByGuest, type ReplyGuest, type ReplyRow } from "./replies";

const events = [
  { id: "e1", name: "Mehendi" },
  { id: "e2", name: "Pheras" },
];
const guests: ReplyGuest[] = [
  { id: "g1", display_name: "Rohan", phone: null, created_at: "2028-01-01T10:00:00Z" },
  { id: "g2", display_name: "Asha", phone: "+91 98765 43210", created_at: "2028-01-02T10:00:00Z" },
];
const row = (guest_id: string, event_id: string, response: ReplyRow["response"], party_size: number, food_choice: string | null = null, allergies: string | null = null): ReplyRow => ({ guest_id, event_id, response, party_size, food_choice, allergies });
const rows = [row("g1", "e1", "yes", 3, "jain", "Peanuts"), row("g1", "e2", "maybe", 2, "jain", "Peanuts"), row("g2", "e1", "yes", 2, "veg"), row("g2", "e2", "no", 0, "veg")];

describe("countsByEvent", () => {
  it("adds up people, not guests, for coming and maybe", () => {
    expect(countsByEvent(events, rows).map((c) => [c.event.name, c.coming, c.maybe, c.notComing])).toEqual([
      ["Mehendi", 5, 0, 0],
      ["Pheras", 0, 2, 1],
    ]);
  });
  it("is all zeros with no replies", () => {
    expect(countsByEvent(events, []).every((c) => c.coming === 0 && c.maybe === 0 && c.notComing === 0)).toBe(true);
  });
});

describe("repliesByGuest", () => {
  const list = repliesByGuest(events, guests, rows);
  it("puts the newest guest first and keeps answers in event order", () => {
    expect(list.map((g) => g.guest.display_name)).toEqual(["Asha", "Rohan"]);
    expect(list[1].answers.map((a) => [a.event.name, a.response, a.party_size])).toEqual([["Mehendi", "yes", 3], ["Pheras", "maybe", 2]]);
  });
  it("carries the food and allergies of the party", () => {
    expect(list[1].food).toBe("jain");
    expect(list[1].allergies).toBe("Peanuts");
    expect(list[0].allergies).toBeNull();
  });
  it("skips events a guest did not answer", () => {
    expect(repliesByGuest(events, guests, [row("g1", "e2", "yes", 1)])[1].answers.map((a) => a.event.name)).toEqual(["Pheras"]);
  });
});

describe("labels", () => {
  it("words each answer", () => {
    expect(answerLabel({ response: "yes", party_size: 1 })).toBe("Coming, 1 person");
    expect(answerLabel({ response: "maybe", party_size: 4 })).toBe("Maybe, 4 people");
    expect(answerLabel({ response: "no", party_size: 0 })).toBe("Not coming");
    expect(foodLabel("jain")).toBe("Jain");
    expect(foodLabel("steak")).toBeNull();
    expect(foodLabel(null)).toBeNull();
  });
});

describe("cateringSummary", () => {
  // five replies: counts and the meal split must match them exactly
  const g = (id: string, name: string): ReplyGuest => ({ id, display_name: name, phone: null, created_at: "2028-01-01T00:00:00Z" });
  const five = [g("a", "Asha"), g("b", "Bose family"), g("c", "Chen"), g("d", "Desai"), g("e", "Esha")];
  const r = [
    row("a", "e1", "yes", 2, "veg"),
    row("b", "e1", "yes", 4, "jain", "Peanuts, shellfish"),
    row("c", "e1", "maybe", 3, "veg", "Gluten"),
    row("d", "e1", "no", 0),
    row("e", "e1", "yes", 1, null, "Dairy"),
    row("a", "e2", "yes", 2, "other"),
    row("e", "e2", "no", 0),
  ];
  const [mehendi, pheras] = cateringSummary(events, five, r);
  it("counts people coming, maybe and not coming per event", () => {
    expect([mehendi.coming, mehendi.maybe, mehendi.notComing]).toEqual([7, 3, 1]);
    expect([pheras.coming, pheras.maybe, pheras.notComing]).toEqual([2, 0, 1]);
  });
  it("splits the meals of people who are coming, with no choice as not said and maybe never counted", () => {
    expect(mehendi.meals).toEqual({ veg: 2, jain: 4, other: 0, unspecified: 1 });
    expect(pheras.meals).toEqual({ veg: 0, jain: 0, other: 2, unspecified: 0 });
  });
  it("lists each allergy with the guest's name, for coming and maybe guests only", () => {
    expect(mehendi.allergies.map((a) => [a.guest, a.text, a.response])).toEqual([
      ["Bose family", "Peanuts, shellfish", "yes"],
      ["Chen", "Gluten", "maybe"],
      ["Esha", "Dairy", "yes"],
    ]);
    expect(pheras.allergies).toEqual([]);
  });
  it("ignores replies of guests that are not in the list, and is all zeros with no replies", () => {
    expect(cateringSummary(events, [], r)[0].coming).toBe(0);
    expect(cateringSummary(events, five, [])[0].meals).toEqual({ veg: 0, jain: 0, other: 0, unspecified: 0 });
  });
  it("writes the same numbers as text for the caterer", () => {
    const t = cateringText("Meera and Dev", [mehendi]);
    expect(t).toContain("Mehendi: 7 coming, 3 maybe, 1 not coming");
    expect(t).toContain("vegetarian 2, Jain 4, other 0, not said 1");
    expect(t).toContain("Allergy: Bose family (4): Peanuts, shellfish");
    expect(t).toContain("Allergy: Chen (3, maybe): Gluten");
  });
});
