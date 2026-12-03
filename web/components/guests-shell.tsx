import type { ReactNode } from "react";

import { WorkspaceShell, type WorkspaceKey } from "@/components/workspace";

export type GuestsTab = Extract<WorkspaceKey, "replies" | "messages" | "gifts">;

type Props = { weddingId: string; names: string; status: string; active: GuestsTab; children: ReactNode };

/** The guest pages (replies, guestbook, gift register): the workspace at full width, no preview beside lists. */
export function GuestsShell({ weddingId, names, status, active, children }: Props) {
  return (
    <WorkspaceShell weddingId={weddingId} names={names} status={status} active={active}>
      {children}
    </WorkspaceShell>
  );
}
