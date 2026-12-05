"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

/* A guests page opened for one invitation (?invitation=) sits inside that invitation's workspace, so "Invitations" is the
   place you are in; "Guests" is lit only for the view across all invitations. */
const LINKS = [
  { href: "/dashboard", label: "Invitations", match: (p: string, one: boolean) => p.startsWith("/dashboard") || p.startsWith("/invitations") || p.startsWith("/editor") || (p.startsWith("/guests") && one) },
  { href: "/guests", label: "Guests", match: (p: string, one: boolean) => p.startsWith("/guests") && !one },
] as const;

/** The two places in the signed-in app: your invitations, and everything your guests sent back. */
export function AppNav({ className = "" }: { className?: string }) {
  const path = usePathname();
  const one = Boolean(useSearchParams().get("invitation"));
  return (
    <nav aria-label="App" className={`flex items-center gap-1 text-[15px] font-medium ${className}`}>
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={l.match(path, one) ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full px-4 ${l.match(path, one) ? "bg-sage" : "hover:bg-surface"}`}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
