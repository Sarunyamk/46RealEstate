import Link from "next/link";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { SignInForm } from "@/features/identity/forms/sign-in-form";
import { forgotPasswordPath } from "../back-office-routes";
import { BackOfficePanel } from "./back-office-panel";

export function SignInScreen({
  unavailable,
  confirmation,
}: {
  unavailable: boolean;
  confirmation: "invitationAccepted" | "passwordResetComplete" | undefined;
}) {
  const { backOffice } = backOfficeMessages;
  return (
    <main className="grid min-h-dvh px-5 py-10">
      <BackOfficePanel>
        <p className="mb-2 text-sm font-medium text-muted-foreground">{backOffice.name}</p>
        <h1 className="text-3xl font-semibold">{backOffice.signIn}</h1>
        {confirmation && (
          <p className="mt-3 rounded-md bg-success/10 p-3 text-sm text-success" role="status">
            {backOffice[confirmation]}
          </p>
        )}
        {unavailable && (
          <p className="mt-3 text-destructive" role="alert">
            {backOffice.unavailable}
          </p>
        )}
        <SignInForm labels={backOffice} />
        <Link
          href={forgotPasswordPath}
          className="mt-3 inline-flex min-h-11 items-center text-sm underline"
        >
          {backOffice.forgotPassword}
        </Link>
      </BackOfficePanel>
    </main>
  );
}
