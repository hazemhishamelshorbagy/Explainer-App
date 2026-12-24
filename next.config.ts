import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Remotion's renderer loads native binaries at runtime, so Node must
  // `require` it directly instead of Next.js bundling it.
  serverExternalPackages: ["@remotion/bundler", "@remotion/renderer"],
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
