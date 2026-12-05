import { notFound } from "next/navigation";
import { AuditEventScreen } from "@/features/identity/components/audit-event-screen";
import { backOfficeLocale } from "@/i18n/locales";

export default async function AuditEventsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if ((await params).locale !== backOfficeLocale) notFound();
  return <AuditEventScreen searchParams={await searchParams} />;
}
