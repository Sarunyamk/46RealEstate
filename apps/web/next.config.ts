import type { NextConfig } from "next";

export default {
  transpilePackages: ["@46/ui", "@46/api-client"],
  poweredByHeader: false,
  async redirects() {
    return [{ source: "/", destination: "/th", permanent: false }];
  },
} satisfies NextConfig;
