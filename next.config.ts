
import type { NextConfig } from "next";

// أدوات الصيانة (page.dev.tsx) تُبنى في `next dev` فقط، فلا تدخل out/ ولا APK.
const PAGE_EXTENSIONS = ["tsx", "ts", "jsx", "js"];
// قيمة PHASE_DEVELOPMENT_SERVER في next/constants.
const DEVELOPMENT_PHASE = "phase-development-server";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  allowedDevOrigins: ["127.0.0.1"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default function config(phase: string): NextConfig {
  return {
    ...nextConfig,
    pageExtensions:
      phase === DEVELOPMENT_PHASE
        ? ["dev.tsx", ...PAGE_EXTENSIONS]
        : PAGE_EXTENSIONS,
  };
}
