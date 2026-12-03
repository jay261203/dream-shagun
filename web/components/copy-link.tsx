"use client";

import { useState } from "react";

import { btnQuiet } from "@/components/app-ui";

/** Shows an invitation's link with a button that copies it. */
export function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the browser refused clipboard access; the link is still shown to copy by hand */
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <code className="min-w-0 flex-1 truncate rounded-control bg-surface px-3 py-2 text-[14px]">{path}</code>
      <button type="button" onClick={copy} className={btnQuiet}>{copied ? "Copied" : "Copy link"}</button>
    </div>
  );
}
