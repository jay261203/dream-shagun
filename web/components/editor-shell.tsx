import type { ReactNode } from "react";

import { WorkspaceShell, type WorkspaceKey } from "@/components/workspace";

export type EditorSection = Extract<WorkspaceKey, "story" | "journey" | "events" | "sections" | "look" | "wishes" | "publish">;

type Props = { weddingId: string; names: string; status: string; active: EditorSection; children: ReactNode };

/** The editing pages: the workspace with the live phone preview beside the form. */
export function EditorShell({ weddingId, names, status, active, children }: Props) {
  return (
    <WorkspaceShell weddingId={weddingId} names={names} status={status} active={active} preview>
      {children}
    </WorkspaceShell>
  );
}
