import { notFound, redirect } from "next/navigation";
import { backOfficePath } from "@/features/identity/back-office-routes";
import { SignInScreen } from "@/features/identity/components/sign-in-screen";
import { isLocale } from "@/i18n/locales";
import { readBackOfficeSession } from "@/server/auth/session";

export default async function SignInPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const session = await readBackOfficeSession();
  if (session === "signed-in") redirect(backOfficePath(locale));
  return <SignInScreen locale={locale} unavailable={session === "unavailable"} />;
}
