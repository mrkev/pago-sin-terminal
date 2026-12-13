import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async redirects() {
    // The example page lives at the short link the landing page shows.
    return [
      { source: "/ejemplo", destination: "/cafe-ejemplar", permanent: false },
    ];
  },
};

export default nextConfig;
