import type { NextConfig } from "next";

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
  cacheComponents: true,
  // Replies, messages and the gift register moved out of the editor into the guests area (28 Nov 2026). Old links,
  // bookmarks and emails keep working; the guests area itself opens on its replies.
  async redirects() {
    return [
      { source: "/editor/:id/:tab(replies|messages|gifts)", destination: "/invitations/:id/:tab", permanent: true },
      { source: "/invitations/:id", destination: "/invitations/:id/replies", permanent: false },
    ];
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
