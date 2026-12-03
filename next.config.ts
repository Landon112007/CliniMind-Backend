import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Configuración optimizada para servidor API / Backend-for-Frontend
  poweredByHeader: false,
  output: "standalone",
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
