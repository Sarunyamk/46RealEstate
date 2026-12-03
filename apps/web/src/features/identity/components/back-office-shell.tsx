import Link from "next/link";
import type { ReactNode } from "react";
import { getMessages } from "@/i18n/get-messages";
import { type Locale, localeNames, supportedLocales } from "@/i18n/locales";
import { siteName } from "@/site";
import { backOfficePath } from "@/features/identity/back-office-routes";

export async function BackOfficeShell({
  children,
  locale,
}: {
  children: ReactNode;
  locale: Locale;
}) {
  const { header } = await getMessages(locale);
  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 sm:px-10">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border py-6">
        <Link className="font-semibold tracking-wide text-primary" href={`/${locale}`}>
          {siteName}
        </Link>
        <nav aria-label={header.languageSwitcher}>
          {supportedLocales
            .filter((target) => target !== locale)
            .map((target) => (
              <Link
                className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
                href={backOfficePath(target)}
                hrefLang={target}
                lang={target}
                key={target}
              >
                {localeNames[target]}
              </Link>
            ))}
        </nav>
      </header>
      <main className="grid flex-1 place-items-center py-10 sm:py-16">
        <section className="w-full max-w-md rounded-xl border border-border bg-card px-6 py-8 sm:p-10">
          {children}
        </section>
      </main>
    </div>
  );
}
