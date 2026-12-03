import { notFound, redirect } from "next/navigation";
import { signInPath } from "@/features/identity/back-office-routes";
import { SessionScreen } from "@/features/identity/components/session-screen";
import { isLocale } from "@/i18n/locales";
import { readBackOfficeSession } from "@/server/auth/session";

export default async function BackOfficePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const session = await readBackOfficeSession();
  if (session === "signed-out") redirect(signInPath(locale));
  return <SessionScreen locale={locale} session={session} />;
}
