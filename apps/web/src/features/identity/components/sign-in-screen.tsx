import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { SignInForm } from "@/features/identity/forms/sign-in-form";
import { BackOfficePanel } from "./back-office-panel";

export function SignInScreen({ unavailable }: { unavailable: boolean }) {
  const { backOffice } = backOfficeMessages;
  return (
    <BackOfficePanel>
      <p className="mb-2 text-sm font-medium text-primary">{backOffice.name}</p>
      <h1 className="text-3xl font-semibold">{backOffice.signIn}</h1>
      {unavailable && (
        <p className="mt-3 text-destructive" role="alert">
          {backOffice.unavailable}
        </p>
      )}
      <SignInForm labels={backOffice} />
    </BackOfficePanel>
  );
}
