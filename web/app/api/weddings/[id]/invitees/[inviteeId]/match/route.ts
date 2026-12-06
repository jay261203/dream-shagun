import { forwardToApi, isId, isSameOrigin, refuse } from "@/lib/api-bridge";

/** Confirm (or undo) which reply is this person on the guest list. The API checks both belong to this invitation. */
export async function PUT(request: Request, ctx: { params: Promise<{ id: string; inviteeId: string }> }) {
  const { id, inviteeId } = await ctx.params;
  if (!isSameOrigin(request)) return refuse(403, "Not allowed");
  if (!isId(id) || !isId(inviteeId)) return refuse(404, "Person not found");
  const body = await request.text();
  if (body.length > 500) return refuse(413, "That is too much text");
  return forwardToApi(`/weddings/${id}/invitees/${inviteeId}/match`, { method: "PUT", body });
}
