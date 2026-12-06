import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { pageTitle } from "@/lib/brand";
import { listTemplates } from "@/lib/templates/list";
import { currentClaims } from "@/lib/supabase/server";

import { CreateForm } from "./create-form";

export const metadata: Metadata = { title: pageTitle("New invitation") };

export default function CreatePage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-7 px-5 py-10 sm:py-12">
      <Suspense fallback={<div className="min-h-40" aria-busy="true" />}>
        <CreateGate />
      </Suspense>
    </main>
  );
}

async function CreateGate() {
  const claims = await currentClaims().catch(() => null);
  if (!claims) redirect("/login?next=/create");
  const templates = (await listTemplates()).map((t) => ({ id: t.id, name: t.name, preview: `/previews/${t.id}-cover.webp` }));
  return <CreateForm templates={templates} />;
}
