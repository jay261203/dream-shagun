import { forwardToApi, isId, isSameOrigin, refuse } from "@/lib/api-bridge";

const MAX_BODY = 5_000;

/** Add one person to this wedding's guest list. The API checks that the signed-in person belongs to it. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isSameOrigin(request)) return refuse(403, "Not allowed");
  if (!isId(id)) return refuse(404, "Wedding not found");
  const body = await request.text();
  if (body.length > MAX_BODY) return refuse(413, "That is too much text");
  return forwardToApi(`/weddings/${id}/invitees`, { method: "POST", body });
}

/** The guest list, as the API gives it to a member of this wedding. */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isId(id)) return refuse(404, "Wedding not found");
  return forwardToApi(`/weddings/${id}/invitees`, { method: "GET" });
}
