import type { NextConfig } from "next";
import path from "node:path";

// Development only: lets a phone on the same Wi-Fi open the dev server by the computer's address.
// Covers the private network ranges; add anything else (a tunnel, for example) in ALLOWED_DEV_ORIGINS, comma separated.
const privateNetworks = ["192.168.*.*", "10.*.*.*", ...Array.from({ length: 16 }, (_, i) => `172.${16 + i}.*.*`)];
const extraDevOrigins = (process.env.ALLOWED_DEV_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  allowedDevOrigins: [...privateNetworks, ...extraDevOrigins],
  // Docker images set DOCKER_BUILD=1 to get a minimal standalone server.
  // Vercel builds leave it unset and use their own output.
  output: process.env.DOCKER_BUILD ? "standalone" : undefined,
  // The server reads these files while it runs, and on Vercel a function only gets the files listed here. templates/
  // sits beside web/, so the trace starts at the repository root. Docker mounts templates/ itself and needs neither.
  ...(process.env.DOCKER_BUILD
    ? {}
    : {
        outputFileTracingRoot: path.join(__dirname, ".."),
        outputFileTracingIncludes: { "/*": ["../templates/**/*", "./public/guest/**/*", "./public/previews/**/*"] },
      }),
  cacheComponents: true,
  // Replies, messages and the gift register moved out of the editor into the guests area (28 Nov 2026). Old links,
  // bookmarks and emails keep working; the guests area itself opens on its replies.
  async redirects() {
    // Replies, messages and gifts moved out of the editor and then out of the invitation into the Guests area (3 Dec 2026).
    const tabs = { replies: "/guests", messages: "/guests/guestbook", gifts: "/guests/gifts" } as const;
    return Object.entries(tabs).flatMap(([tab, to]) => [
      { source: `/editor/:id/${tab}`, destination: `${to}?invitation=:id`, permanent: true },
      { source: `/invitations/:id/${tab}`, destination: `${to}?invitation=:id`, permanent: true },
    ]);
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
