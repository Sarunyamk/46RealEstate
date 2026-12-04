import Link from "next/link";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { accountListPath, backOfficePath } from "@/features/identity/back-office-routes";
import { BackOfficeWorkspace } from "./back-office-workspace";

export function SessionScreen({ session }: { session: "signed-in" | "unavailable" }) {
  const { backOffice, accounts } = backOfficeMessages;
  return (
    <BackOfficeWorkspace active="overview" showSignOut={session === "signed-in"}>
      <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">{backOffice.overview}</h1>
      {session === "signed-in" ? (
        <section className="mt-6 rounded-xl border border-border bg-card p-5 sm:p-6">
          <p className="mt-3 text-success">{backOffice.active}</p>
          <Link className="mt-4 flex min-h-11 items-center underline" href={accountListPath()}>
            {accounts.heading}
          </Link>
        </section>
      ) : (
        <>
          <p className="mt-3 text-destructive" role="alert">
            {backOffice.unavailable}
          </p>
          <Link className="mt-4 inline-flex min-h-11 items-center underline" href={backOfficePath}>
            {backOffice.retry}
          </Link>
        </>
      )}
    </BackOfficeWorkspace>
  );
}
