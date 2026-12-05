import { notFound, redirect } from "next/navigation";
import { backOfficePath } from "@/features/identity/back-office-routes";
import { SignInScreen } from "@/features/identity/components/sign-in-screen";
import { backOfficeLocale } from "@/i18n/locales";
import { readBackOfficeSession } from "@/server/auth/session";

export default async function SignInPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ invitation?: string | string[] }>;
}) {
  const { locale } = await params;
  if (locale !== backOfficeLocale) notFound();
  const session = await readBackOfficeSession();
  if (session === "signed-in") redirect(backOfficePath);
  return (
    <SignInScreen
      unavailable={session === "unavailable"}
      invitationAccepted={(await searchParams).invitation === "accepted"}
    />
  );
}
