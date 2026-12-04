import Link from "next/link";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { accountListPath, backOfficePath } from "@/features/identity/back-office-routes";
import { BackOfficePanel } from "./back-office-panel";
import { SignOutButton } from "./sign-out-button";

export function SessionScreen({ session }: { session: "signed-in" | "unavailable" }) {
  const { backOffice, accounts } = backOfficeMessages;
  return (
    <BackOfficePanel>
      <h1 className="text-3xl font-semibold">{backOffice.name}</h1>
      {session === "signed-in" ? (
        <>
          <p className="mt-3 text-success">{backOffice.active}</p>
          <Link className="mt-4 flex min-h-11 items-center underline" href={accountListPath()}>
            {accounts.heading}
          </Link>
          <SignOutButton labels={backOffice} />
        </>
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
    </BackOfficePanel>
  );
}
