import { forwardToApi, isId, isSameOrigin, refuse } from "@/lib/api-bridge";

/** Delete this whole invitation. The API allows only the person who made it, and the page asks them to type the names first. */
export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isSameOrigin(request)) return refuse(403, "Not allowed");
  if (!isId(id)) return refuse(404, "Wedding not found");
  return forwardToApi(`/weddings/${id}`, { method: "DELETE" });
}
