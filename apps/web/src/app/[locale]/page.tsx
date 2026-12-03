import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, messages } from "../../i18n/locales";
import { getApiLiveness } from "../../server/api/health";
import { ConnectionCheck } from "./connection-check";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const message = messages[locale];
  const alive = await getApiLiveness();
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-20 px-6 py-10">
      <header className="flex items-center justify-between gap-4 border-b border-border pb-6">
        <strong>{message.title}</strong>
        <Link
          className="underline underline-offset-4"
          href={`/${message.other}`}
          hrefLang={message.other}
        >
          {message.switchLabel}
        </Link>
      </header>
      <section className="space-y-6">
        <p className="text-primary">{message.label}</p>
        <h1 className="max-w-xl text-4xl font-semibold sm:text-6xl">{message.heading}</h1>
        <ConnectionCheck
          initialAlive={alive}
          check={message.check}
          connected={message.connected}
          unavailable={message.unavailable}
        />
      </section>
    </main>
  );
}
