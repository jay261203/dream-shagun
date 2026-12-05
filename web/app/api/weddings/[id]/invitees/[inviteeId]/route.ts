import { forwardToApi, isId, isSameOrigin, refuse } from "@/lib/api-bridge";

type Ctx = { params: Promise<{ id: string; inviteeId: string }> };

const MAX_BODY = 5_000;

/** Change a person on the guest list. */
export async function PUT(request: Request, ctx: Ctx) {
  const { id, inviteeId } = await ctx.params;
  if (!isSameOrigin(request)) return refuse(403, "Not allowed");
  if (!isId(id) || !isId(inviteeId)) return refuse(404, "Person not found");
  const body = await request.text();
  if (body.length > MAX_BODY) return refuse(413, "That is too much text");
  return forwardToApi(`/weddings/${id}/invitees/${inviteeId}`, { method: "PUT", body });
}

/** Remove a person from the guest list. */
export async function DELETE(request: Request, ctx: Ctx) {
  const { id, inviteeId } = await ctx.params;
  if (!isSameOrigin(request)) return refuse(403, "Not allowed");
  if (!isId(id) || !isId(inviteeId)) return refuse(404, "Person not found");
  return forwardToApi(`/weddings/${id}/invitees/${inviteeId}`, { method: "DELETE" });
}
