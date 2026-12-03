import { WorkspaceHeader } from "@/components/workspace";

/** The signed-in app: dashboard, an invitation's workspace, the editor and the Guests area. One top bar for all of them, so it stays put as you move between pages. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <WorkspaceHeader />
      {children}
    </>
  );
}
