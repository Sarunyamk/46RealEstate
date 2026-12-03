import { notFound } from "next/navigation";
import { HomeScreen } from "@/features/home/components/home-screen";
import { isLocale } from "@/i18n/locales";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <HomeScreen locale={locale} />;
}
