import Link from "next/link";
import type { ReactNode } from "react";
import { backOfficeLocale } from "@/i18n/locales";
import { siteName } from "@/site";

export function BackOfficeShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 sm:px-10">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border py-6">
        <Link className="font-semibold tracking-wide text-primary" href={`/${backOfficeLocale}`}>
          {siteName}
        </Link>
      </header>
      <main className="flex min-w-0 flex-1 flex-col py-10 sm:py-16">{children}</main>
    </div>
  );
}
