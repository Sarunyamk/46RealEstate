import Link from "next/link";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { signInPath } from "../back-office-routes";
import { InvitationForm } from "../forms/invitation-form";
import { BackOfficePanel } from "./back-office-panel";

export function InvitationScreen() {
  const { backOffice, invitation } = backOfficeMessages;
  return (
    <main className="grid min-h-dvh px-5 py-10">
      <BackOfficePanel>
        <p className="mb-2 text-sm font-medium text-muted-foreground">{backOffice.name}</p>
        <h1 className="text-3xl leading-tight font-semibold">{invitation.heading}</h1>
        <p className="mt-3 text-muted-foreground">{invitation.description}</p>
        <InvitationForm labels={invitation} />
        <Link
          href={signInPath}
          className="mt-3 inline-flex min-h-11 items-center text-sm underline"
        >
          {backOffice.signIn}
        </Link>
      </BackOfficePanel>
    </main>
  );
}
