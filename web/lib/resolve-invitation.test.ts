import { describe, expect, it } from "vitest";

import { resolveInvitation } from "./resolve-invitation";

const a = { id: "a" };
const b = { id: "b" };

describe("resolveInvitation", () => {
  it("uses the invitation in the address when it is the person's", () => {
    expect(resolveInvitation([a, b], "b", "/guests")).toEqual({ kind: "selected", invitation: b });
    expect(resolveInvitation([a, b], ["a", "b"], "/guests")).toEqual({ kind: "selected", invitation: a });
  });
  it("goes to the only invitation when none or a wrong one is given", () => {
    expect(resolveInvitation([a], undefined, "/guests/catering")).toEqual({ kind: "redirect", to: "/guests/catering?invitation=a" });
    expect(resolveInvitation([a], "zzz", "/guests/gifts")).toEqual({ kind: "redirect", to: "/guests/gifts?invitation=a" });
  });
  it("never picks the first of several: it goes to the dashboard", () => {
    expect(resolveInvitation([a, b], undefined, "/guests/catering")).toEqual({ kind: "redirect", to: "/dashboard" });
    expect(resolveInvitation([a, b], "not-mine", "/guests/gifts")).toEqual({ kind: "redirect", to: "/dashboard" });
  });
  it("goes to the dashboard when there are none", () => {
    expect(resolveInvitation([], undefined, "/guests")).toEqual({ kind: "redirect", to: "/dashboard" });
  });
});
