import Link from "next/link";
import { getMessages } from "@/i18n/get-messages";
import type { Locale } from "@/i18n/locales";
import { accountListPath, backOfficePath } from "@/features/identity/back-office-routes";
import { BackOfficePanel } from "./back-office-panel";
import { SignOutButton } from "./sign-out-button";

export async function SessionScreen({
  locale,
  session,
}: {
  locale: Locale;
  session: "signed-in" | "unavailable";
}) {
  const { backOffice, accounts } = await getMessages(locale);
  return (
    <BackOfficePanel>
      <h1 className="text-3xl font-semibold">{backOffice.name}</h1>
      {session === "signed-in" ? (
        <>
          <p className="mt-3 text-success">{backOffice.active}</p>
          <Link
            className="mt-4 flex min-h-11 items-center underline"
            href={accountListPath(locale)}
          >
            {accounts.heading}
          </Link>
          <SignOutButton locale={locale} labels={backOffice} />
        </>
      ) : (
        <>
          <p className="mt-3 text-destructive" role="alert">
            {backOffice.unavailable}
          </p>
          <Link
            className="mt-4 inline-flex min-h-11 items-center underline"
            href={backOfficePath(locale)}
          >
            {backOffice.retry}
          </Link>
        </>
      )}
    </BackOfficePanel>
  );
}
