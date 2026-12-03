import type { NextConfig } from "next";
import { defaultLocale } from "./src/i18n/locales";

export default {
  transpilePackages: ["@46/ui", "@46/api-client"],
  poweredByHeader: false,
  async redirects() {
    return [{ source: "/", destination: `/${defaultLocale}`, permanent: false }];
  },
} satisfies NextConfig;
