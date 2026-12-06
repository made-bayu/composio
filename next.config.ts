import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg"],
  // Pin serverless functions to the same region as the Supabase project
  // (ap-southeast-2 / Sydney). A cross-region round trip costs ~250ms.
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
};

export default nextConfig;
