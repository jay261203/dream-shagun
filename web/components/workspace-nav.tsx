import Link from "next/link";
import type { ReactNode } from "react";

/* The sidebar of an invitation's workspace, as plain markup that needs no data to draw. The real shell fills in the
   names, date and counts; the loading placeholder draws the same sidebar at once, so moving between pages never makes
   the navigation disappear and come back. */

export type WorkspaceKey =
  | "overview"
  | "story" | "journey" | "events" | "sections" | "look" | "wishes"
  | "list" | "replies" | "guestbook" | "catering" | "gifts"
  | "publish" | "settings";

export type NavItem = { key: WorkspaceKey; label: string; href: string; badge?: number };
export type NavGroup = { title: string | null; items: NavItem[] };

export type Mode = "manage" | "guests";

const GUEST_KEYS: WorkspaceKey[] = ["list", "replies", "guestbook", "catering", "gifts"];
export const modeOf = (key: WorkspaceKey | null): Mode => (key && GUEST_KEYS.includes(key) ? "guests" : "manage");

/** What each of the two parts lists. Manage: look at it, edit it, share it. Guests: what guests sent back. */
export function workspaceGroups(weddingId: string, mode: Mode, badges: { list?: number; replies?: number; guestbook?: number } = {}): NavGroup[] {
  const edit = `/editor/${weddingId}`;
  const guests = (path: string) => `${path}?invitation=${weddingId}`;
  if (mode === "guests") {
    return [
      {
        title: null,
        items: [
          { key: "list", label: "Guest list", href: guests("/guests/list"), badge: badges.list },
          { key: "replies", label: "Replies", href: guests("/guests"), badge: badges.replies },
          { key: "guestbook", label: "Guestbook", href: guests("/guests/guestbook"), badge: badges.guestbook },
          { key: "catering", label: "Catering", href: guests("/guests/catering") },
          { key: "gifts", label: "Gift register", href: guests("/guests/gifts") },
        ],
      },
    ];
  }
  return [
    { title: null, items: [{ key: "overview", label: "Overview", href: `/invitations/${weddingId}` }] },
    {
      title: "Invitation",
      items: [
        { key: "story", label: "Couple and story", href: `${edit}/story` },
        { key: "journey", label: "Our journey", href: `${edit}/journey` },
        { key: "events", label: "Events", href: `${edit}/events` },
        { key: "sections", label: "Sections", href: `${edit}/sections` },
        { key: "look", label: "Look and music", href: `${edit}/look` },
        { key: "wishes", label: "Gifts and wishes", href: `${edit}/wishes` },
      ],
    },
    {
      title: "Share",
      items: [
        { key: "publish", label: "Publish and share", href: `${edit}/publish` },
        { key: "settings", label: "Settings", href: `${edit}/settings` },
      ],
    },
  ];
}

/** Which workspace page an address is, so a placeholder can mark it before the page has loaded. */
export function activeKeyFromPath(pathname: string): WorkspaceKey | null {
  if (/^\/invitations\/[^/]+\/?$/.test(pathname)) return "overview";
  const editor = /^\/editor\/[^/]+\/([a-z]+)/.exec(pathname)?.[1];
  if (editor && ["story", "journey", "events", "sections", "look", "wishes", "publish", "settings"].includes(editor)) return editor as WorkspaceKey;
  if (pathname === "/guests") return "replies";
  if (pathname === "/guests/list") return "list";
  const guests = /^\/guests\/([a-z]+)/.exec(pathname)?.[1];
  if (guests === "guestbook" || guests === "catering" || guests === "list") return guests;
  if (guests === "gifts") return "gifts";
  return null;
}

type Props = {
  groups: NavGroup[];
  active: WorkspaceKey | null;
  weddingId: string;
  /** The invitation's header card (names, date, state); a placeholder while they load. */
  card: ReactNode;
  /** Names for the phone menu's one-line summary. */
  names: string;
};

export function WorkspaceSidebar({ groups, active, weddingId, card, names }: Props) {
  const mode = modeOf(active);
  const current = groups.flatMap((g) => g.items).find((i) => i.key === active);
  const link = (i: NavItem) => (
    <Link
      key={i.key}
      href={i.href}
      aria-current={i.key === active ? "page" : undefined}
      className={`flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 text-[15px] lg:min-h-10 ${i.key === active ? "bg-sage font-medium" : "hover:bg-surface"}`}
    >
      {i.label}
      {i.badge ? <span className="rounded-full bg-white px-2 py-0.5 text-[12px] text-muted ring-1 ring-line">{i.badge}</span> : null}
    </Link>
  );
  const list = groups.map((g) => (
    <div key={g.title ?? "top"} className="mb-3 last:mb-0">
      {g.title ? <p className="px-3 pb-1 pt-1 text-xs font-medium uppercase tracking-wide text-muted">{g.title}</p> : null}
      <div className="flex flex-col">{g.items.map(link)}</div>
    </div>
  ));
  return (
    <aside className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:w-60 lg:shrink-0 lg:self-start lg:overflow-y-auto">
      <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-2 text-[15px] text-muted hover:text-ink">
        <span aria-hidden="true">←</span> All invitations
      </Link>
      <div className="mt-2 hidden lg:block">{card}</div>
      <div role="group" aria-label="Part of this invitation" className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-surface p-1">
        {(["manage", "guests"] as const).map((m) => (
          <Link
            key={m}
            href={m === "manage" ? `/invitations/${weddingId}` : `/guests?invitation=${weddingId}`}
            aria-current={m === mode ? "true" : undefined}
            className={`flex min-h-10 items-center justify-center rounded-lg text-[15px] ${m === mode ? "bg-white font-medium shadow-sm ring-1 ring-line" : "text-muted hover:text-ink"}`}
          >
            {m === "manage" ? "Manage" : "Guests"}
          </Link>
        ))}
      </div>
      {/* Phones: one line that says where you are and opens the whole list. */}
      <details className="group mt-1 rounded-xl border border-line bg-white lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-[15px] [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 truncate">
            {names ? <span className="text-muted">{names} · </span> : null}
            <b className="font-medium">{current?.label ?? "Menu"}</b>
          </span>
          <span aria-hidden="true" className="text-muted transition group-open:rotate-180">▾</span>
        </summary>
        <nav aria-label="Invitation workspace" className="border-t border-line p-2">{list}</nav>
      </details>
      <nav aria-label="Invitation workspace" className="mt-4 hidden lg:block">{list}</nav>
    </aside>
  );
}
