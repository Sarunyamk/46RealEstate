import Link from "next/link";
import { notFound } from "next/navigation";
import { getMessages } from "../../i18n/get-messages";
import { isLocale, localeNames, supportedLocales } from "../../i18n/locales";
import { getApiLiveness } from "../../server/api/health";
import { siteName } from "../../site";
import { ConnectionCheck } from "./connection-check";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [{ header, home }, alive] = await Promise.all([getMessages(locale), getApiLiveness()]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-20 px-6 py-10">
      <header className="flex items-center justify-between gap-4 border-b border-border pb-6">
        <strong>{siteName}</strong>
        <nav aria-label={header.languageSwitcher} className="flex flex-wrap gap-4">
          {supportedLocales
            .filter((target) => target !== locale)
            .map((target) => (
              <Link
                key={target}
                className="underline underline-offset-4"
                href={`/${target}`}
                hrefLang={target}
                lang={target}
              >
                {localeNames[target]}
              </Link>
            ))}
        </nav>
      </header>
      <section className="space-y-6">
        <p className="text-primary">{home.label}</p>
        <h1 className="max-w-xl text-4xl font-semibold sm:text-6xl">{home.heading}</h1>
        <ConnectionCheck initialAlive={alive} {...home.connection} />
      </section>
    </main>
  );
}
