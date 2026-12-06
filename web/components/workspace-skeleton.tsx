"use client";

import { useParams, usePathname, useSearchParams } from "next/navigation";

import { WorkspaceSidebar, activeKeyFromPath, modeOf, workspaceGroups } from "@/components/workspace-nav";

/**
 * What shows while a workspace page loads: the sidebar exactly where it will be, and a quiet block for the content. The
 * invitation's id is in the address, so the links work at once and the current page is marked; only the names and counts
 * arrive later. Outside a workspace (no invitation in the address) it is just a loading line.
 */
export function WorkspaceSkeleton() {
  const params = useParams<{ id?: string }>();
  const search = useSearchParams();
  const path = usePathname();
  const id = params.id ?? search.get("invitation");
  if (!id) return <main className="flex-1 px-5 py-16 text-center text-muted">Loading...</main>;
  const active = activeKeyFromPath(path);
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-5 py-4 sm:px-8 lg:flex-row lg:gap-8 lg:py-8">
      <WorkspaceSidebar
        groups={workspaceGroups(id, modeOf(active), { showGifts: active === "gifts" })}
        active={active}
        weddingId={id}
        names=""
        card={<div className="h-[104px] animate-pulse rounded-xl bg-sage/70" aria-hidden="true" />}
      />
      <main aria-busy="true" className="min-w-0 flex-1">
        <p className="sr-only">Loading...</p>
        <div aria-hidden="true" className="h-10 w-2/5 animate-pulse rounded-lg bg-surface" />
        <div aria-hidden="true" className="mt-6 h-64 animate-pulse rounded-xl bg-surface" />
      </main>
    </div>
  );
}
