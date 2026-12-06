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

/* One set of outline icons (24px grid, 1.7 stroke, round caps) so every item reads the same. */
const ICONS: Record<WorkspaceKey, string> = {
  overview: "M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6",
  story: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  journey: "M4 6h16M4 12h10M4 18h16M18 11l2 2-2 2",
  events: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  sections: "M4 5h16M4 12h16M4 19h16M8 3v4M16 10v4M10 17v4",
  look: "M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-1.4-1.3-1.5-1.3-2.7 0-1 .8-1.5 1.8-1.5H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01",
  wishes: "M20 12v8H4v-8M2 8h20v4H2zM12 8v12M12 8c-3 0-4-4-1.5-4C12 4 12 8 12 8zm0 0c3 0 4-4 1.5-4C12 4 12 8 12 8z",
  publish: "M12 16V4M7 9l5-5 5 5M5 20h14",
  settings: "M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6",
  list: "M9 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 21v-1a6 6 0 0 1 12 0v1M17 11a3 3 0 1 0 0-5M21 21v-1a5 5 0 0 0-3-4.6",
  replies: "M4 5h16v11H9l-5 4zM8 9h8M8 12h5",
  guestbook: "M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6",
  catering: "M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2.5 1-4 4-4 8h4",
  gifts: "M20 12v8H4v-8M2 8h20v4H2zM12 8v12M12 8c-3 0-4-4-1.5-4C12 4 12 8 12 8zm0 0c3 0 4-4 1.5-4C12 4 12 8 12 8z",
};

export function NavIcon({ name }: { name: WorkspaceKey }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-muted">
      <path d={ICONS[name]} />
    </svg>
  );
}

type NavOptions = { list?: number; replies?: number; guestbook?: number; /** Gift register is listed only when gifts are on or it already has records. */ showGifts?: boolean };

/** What each of the two parts lists. Manage: look at it, edit it, share it. Guests: the people and what they sent back. */
export function workspaceGroups(weddingId: string, mode: Mode, options: NavOptions = {}): NavGroup[] {
  const edit = `/editor/${weddingId}`;
  const guests = (path: string) => `${path}?invitation=${weddingId}`;
  if (mode === "guests") {
    return [
      {
        title: null,
        items: [
          { key: "list", label: "Guest list", href: guests("/guests/list"), badge: options.list },
          { key: "replies", label: "Replies", href: guests("/guests"), badge: options.replies },
          { key: "guestbook", label: "Guestbook", href: guests("/guests/guestbook"), badge: options.guestbook },
          { key: "catering", label: "Catering", href: guests("/guests/catering") },
          ...(options.showGifts === false ? [] : [{ key: "gifts" as const, label: "Gift register", href: guests("/guests/gifts") }]),
        ],
      },
    ];
  }
  return [
    { title: null, items: [{ key: "overview", label: "Overview", href: `/invitations/${weddingId}` }] },
    {
      title: "Invitation",
      items: [
        { key: "story", label: "Details & story", href: `${edit}/story` },
        { key: "journey", label: "Our story", href: `${edit}/journey` },
        { key: "events", label: "Events", href: `${edit}/events` },
        { key: "sections", label: "Sections", href: `${edit}/sections` },
        { key: "look", label: "Design & music", href: `${edit}/look` },
      ],
    },
    {
      title: "Share",
      items: [
        { key: "publish", label: "Publish & share", href: `${edit}/publish` },
        { key: "wishes", label: "Gift settings", href: `${edit}/wishes` },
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
      <span className="flex min-w-0 items-center gap-2.5"><NavIcon name={i.key} /><span className="truncate">{i.label}</span></span>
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
