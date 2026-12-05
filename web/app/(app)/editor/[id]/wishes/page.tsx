import type { Metadata } from "next";
import { Suspense } from "react";

import { WorkspaceSkeleton } from "@/components/workspace-skeleton";

import { EditorShell } from "@/components/editor-shell";
import { loadEditorWedding } from "@/lib/editor-context";
import type { SideForm } from "@/lib/sides";
import { createClient } from "@/lib/supabase/server";

import { WishesEditor } from "./wishes-editor";
import { pageTitle } from "@/lib/brand";

export const metadata: Metadata = { title: pageTitle("Gifts and wishes") };

export default function WishesPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <Suspense fallback={<Suspense fallback={null}><WorkspaceSkeleton /></Suspense>}>
        <Content params={params} />
      </Suspense>
    </>
  );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const w = await loadEditorWedding(id, "wishes");

  // UPI IDs and payee names are not readable from the weddings table by anyone signed in; this function returns them
  // only to the wedding's own family (DS-28).
  const supabase = await createClient();
  const [{ data: moneyRows }, { data: wishes }] = await Promise.all([
    supabase.rpc("my_gift_sides", { p_wedding_id: id }),
    supabase.from("wishes").select("side, title").eq("wedding_id", id),
  ]);
  const money = moneyRows?.[0] ?? null;
  const wish = (side: string) => wishes?.find((x) => x.side === side)?.title ?? "";
  const initial: Record<"bride" | "groom", SideForm> = {
    bride: { upi_id: money?.bride_side_upi ?? "", payee_name: money?.bride_side_payee_name ?? "", wish: wish("bride") },
    groom: { upi_id: money?.groom_side_upi ?? "", payee_name: money?.groom_side_payee_name ?? "", wish: wish("groom") },
  };

  return (
    <EditorShell weddingId={id} names={`${w.bride_name} and ${w.groom_name}`} status={w.status} active="wishes">
      <WishesEditor weddingId={id} slug={w.slug} published={w.status === "published"} giftMode={w.gift_mode} brideName={w.bride_name} groomName={w.groom_name} initial={initial} />
    </EditorShell>
  );
}
