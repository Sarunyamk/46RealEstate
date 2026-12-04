import { notFound } from "next/navigation";
import { AccountListScreen } from "@/features/identity/components/account-list-screen";
import { isLocale } from "@/i18n/locales";

export default async function UsersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <AccountListScreen locale={locale} searchParams={await searchParams} />;
}
