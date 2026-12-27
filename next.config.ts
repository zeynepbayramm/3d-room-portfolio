import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // for the internet the site is a folder of plain files (out/); see NOTES-SERVER.md
  output: process.env.NEXT_PUBLIC_NOTES === "online" ? "export" : undefined,
  // three.js ships ESM examples that Next must transpile
  transpilePackages: ["three"],
};

export default nextConfig;
