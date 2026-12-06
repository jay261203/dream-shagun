import { forwardToApi, isId, isSameOrigin, refuse } from "@/lib/api-bridge";

/** Change the invitation's link name. The API allows it only while the invitation is a draft. */
export async function PUT(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isSameOrigin(request)) return refuse(403, "Not allowed");
  if (!isId(id)) return refuse(404, "Wedding not found");
  const body = await request.text();
  if (body.length > 500) return refuse(413, "That is too much text");
  return forwardToApi(`/weddings/${id}/slug`, { method: "PUT", body });
}
