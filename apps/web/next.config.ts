import type { NextConfig } from "next";
import { backOfficeLocale, defaultLocale, supportedLocales } from "./src/i18n/locales";

export default {
  transpilePackages: ["@46/ui", "@46/api-client"],
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/", destination: `/${defaultLocale}`, permanent: false },
      ...supportedLocales
        .filter((locale) => locale !== backOfficeLocale)
        .map((locale) => ({
          source: `/${locale}/back-office/:path*`,
          destination: `/${backOfficeLocale}/back-office/:path*`,
          permanent: true,
        })),
    ];
  },
} satisfies NextConfig;
