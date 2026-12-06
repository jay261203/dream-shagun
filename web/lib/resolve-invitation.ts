/* One rule for every Guests page: which invitation is this page about?
   - A valid `?invitation=` the person belongs to: that one.
   - Missing or not theirs, and they have exactly one: go to the same page for that one.
   - Missing or not theirs, and they have none or several: go to the dashboard to choose. Never guess "the first one",
     which would show one celebration's guests when the person meant another. */

export type Resolved<T> = { kind: "selected"; invitation: T } | { kind: "redirect"; to: string };

export function resolveInvitation<T extends { id: string }>(invitations: T[], wanted: string | string[] | undefined, path: string): Resolved<T> {
  const id = Array.isArray(wanted) ? wanted[0] : wanted;
  const found = invitations.find((w) => w.id === id);
  if (found) return { kind: "selected", invitation: found };
  if (invitations.length === 1) return { kind: "redirect", to: `${path}?invitation=${invitations[0].id}` };
  return { kind: "redirect", to: "/dashboard" };
}
