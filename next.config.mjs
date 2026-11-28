/**
 * The storefront is exported as static HTML (output: "export") so it can be
 * hosted on GitHub Pages or any CDN. All dynamic behaviour (catalog refresh,
 * cart, checkout, admin) talks to Supabase directly from the browser and is
 * protected by Row Level Security + SECURITY DEFINER Postgres functions.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
