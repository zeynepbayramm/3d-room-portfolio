import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // three.js ships ESM examples that Next must transpile
  transpilePackages: ["three"],
  // on Vercel notes and meeting requests go to the shared server, elsewhere they stay in the browser; see NOTES-SERVER.md
  env: { NEXT_PUBLIC_NOTES: process.env.NEXT_PUBLIC_NOTES ?? (process.env.VERCEL ? "online" : "") },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
    { source: "/:folder(models|textures)/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
    { source: "/review", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "Referrer-Policy", value: "no-referrer" }, { key: "Cache-Control", value: "no-store" }] },
  ],
};

export default nextConfig;
