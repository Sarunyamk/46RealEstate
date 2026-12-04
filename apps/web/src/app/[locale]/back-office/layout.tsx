import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { BackOfficeShell } from "@/features/identity/components/back-office-shell";
import { backOfficeLocale } from "@/i18n/locales";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function BackOfficeLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== backOfficeLocale) notFound();
  return <BackOfficeShell>{children}</BackOfficeShell>;
}
