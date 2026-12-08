import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Formulir pengaduan boleh membawa sampai 3 foto (masing-masing maks 3 MB).
    serverActions: { bodySizeLimit: "12mb" },
  },
};

export default nextConfig;
