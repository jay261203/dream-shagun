import { redirect } from "next/navigation";

import { createClient, currentClaims } from "@/lib/supabase/server";

export type MyInvitation = {
  id: string;
  slug: string;
  status: string;
  bride_name: string;
  groom_name: string;
  wedding_date: string | null;
  template_id: string | null;
  color_preset: string | null;
  gift_mode: "off" | "link" | "private";
};

/**
 * Every invitation the signed-in person belongs to, newest first. Not signed in goes to login and comes back to `next`.
 * Row-level security means the query can only ever return the person's own invitations.
 */
export async function loadMyInvitations(next: string): Promise<{ invitations: MyInvitation[]; error: boolean; userId: string }> {
  const claims = await currentClaims().catch(() => null);
  if (!claims) redirect(`/login?next=${encodeURIComponent(next)}`);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("family_members")
    .select("weddings(id, slug, status, bride_name, groom_name, wedding_date, template_id, color_preset, gift_mode)")
    .order("created_at", { ascending: false });
  const invitations = ((data ?? []) as unknown as { weddings: MyInvitation | MyInvitation[] | null }[])
    .map((m) => (Array.isArray(m.weddings) ? m.weddings[0] : m.weddings))
    .filter((w): w is MyInvitation => Boolean(w));
  return { invitations, error: Boolean(error), userId: String(claims.sub ?? "") };
}

export const invitationNames = (w: Pick<MyInvitation, "bride_name" | "groom_name">) => `${w.bride_name} and ${w.groom_name}`;
