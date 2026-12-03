"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "Invitations", match: (p: string) => p.startsWith("/dashboard") || p.startsWith("/invitations") || p.startsWith("/editor") },
  { href: "/guests", label: "Guests", match: (p: string) => p.startsWith("/guests") },
] as const;

/** The two places in the signed-in app: your invitations, and everything your guests sent back. */
export function AppNav({ className = "" }: { className?: string }) {
  const path = usePathname();
  return (
    <nav aria-label="App" className={`flex items-center gap-1 text-[15px] font-medium ${className}`}>
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={l.match(path) ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full px-4 ${l.match(path) ? "bg-sage" : "hover:bg-surface"}`}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
