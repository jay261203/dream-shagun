import type { Metadata } from "next";
import { Suspense } from "react";

import { WorkspaceSkeleton } from "@/components/workspace-skeleton";

import { EditorShell } from "@/components/editor-shell";
import { loadEditorWedding } from "@/lib/editor-context";

import { SectionsEditor } from "./sections-editor";
import { pageTitle } from "@/lib/brand";

export const metadata: Metadata = { title: pageTitle("Sections") };

export default function SectionsPage({ params }: { params: Promise<{ id: string }> }) {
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
  const w = await loadEditorWedding(id, "sections");
  return (
    <EditorShell weddingId={id} names={`${w.bride_name} and ${w.groom_name}`} status={w.status} active="sections">
      <SectionsEditor weddingId={id} initial={w.sections_enabled} />
    </EditorShell>
  );
}
