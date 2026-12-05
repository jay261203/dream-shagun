import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";

import { WorkspaceShell } from "@/components/workspace";
import { WorkspaceSkeleton } from "@/components/workspace-skeleton";
import { pageTitle } from "@/lib/brand";
import { loadEditorWedding } from "@/lib/editor-context";
import { inviteUrl } from "@/lib/publish";
import { createClient } from "@/lib/supabase/server";

import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: pageTitle("Settings") };

export default function SettingsPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Suspense fallback={null}><WorkspaceSkeleton /></Suspense>}>
      <Content params={params} />
    </Suspense>
  );
}

async function siteOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const w = await loadEditorWedding(id, "settings");
  const supabase = await createClient();
  const { data } = await supabase.from("weddings").select("rsvp_deadline").eq("id", id).maybeSingle();
  const names = `${w.bride_name} and ${w.groom_name}`;

  return (
    <WorkspaceShell weddingId={id} names={names} status={w.status} active="settings">
      <h1 className="mb-5 font-display text-4xl tracking-tight">Settings</h1>
      <SettingsForm
        weddingId={id}
        names={names}
        published={w.status === "published"}
        url={inviteUrl(await siteOrigin(), w.slug)}
        deadline={data?.rsvp_deadline ?? null}
      />
    </WorkspaceShell>
  );
}
