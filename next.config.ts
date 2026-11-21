import type { NextConfig } from "next";

// Cloudflare Pages static export. Build it with:
//   CF_STATIC_EXPORT=1 NEXT_PUBLIC_SITE_URL=https://raza-masjid-ghanghori.pages.dev npm run build
// Without CF_STATIC_EXPORT the app runs as a normal Next.js server build.
const isStaticExport = !!process.env.CF_STATIC_EXPORT;

const nextConfig: NextConfig = {
  ...(isStaticExport ? { output: "export" as const } : {}),
};

export default nextConfig;
