import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { SignInForm } from "@/features/identity/forms/sign-in-form";
import { BackOfficePanel } from "./back-office-panel";

export function SignInScreen({
  unavailable,
  invitationAccepted,
}: {
  unavailable: boolean;
  invitationAccepted: boolean;
}) {
  const { backOffice } = backOfficeMessages;
  return (
    <main className="grid min-h-dvh px-5 py-10">
      <BackOfficePanel>
        <p className="mb-2 text-sm font-medium text-muted-foreground">{backOffice.name}</p>
        <h1 className="text-3xl font-semibold">{backOffice.signIn}</h1>
        {invitationAccepted && (
          <p className="mt-3 rounded-md bg-success/10 p-3 text-sm text-success" role="status">
            {backOffice.invitationAccepted}
          </p>
        )}
        {unavailable && (
          <p className="mt-3 text-destructive" role="alert">
            {backOffice.unavailable}
          </p>
        )}
        <SignInForm labels={backOffice} />
      </BackOfficePanel>
    </main>
  );
}
