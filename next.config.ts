import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `next dev` only serves its scripts to localhost by default. Allow ngrok
  // tunnels (the free plan's subdomain changes every session) so the site can
  // be tested on a phone. Production builds aren't affected by this.
  allowedDevOrigins: ["*.ngrok-free.app", "*.ngrok.app"],

  // Hides the "1 Insight" badge in development. It never appears on the live site.
  devIndicators: false,
};

export default nextConfig;