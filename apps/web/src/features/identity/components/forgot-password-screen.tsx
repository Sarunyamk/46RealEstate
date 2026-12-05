import Link from "next/link";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { signInPath } from "../back-office-routes";
import { ForgotPasswordForm } from "../forms/forgot-password-form";
import { BackOfficePanel } from "./back-office-panel";

export function ForgotPasswordScreen() {
  const { backOffice, forgotPassword } = backOfficeMessages;
  return (
    <main className="grid min-h-dvh px-5 py-10">
      <BackOfficePanel>
        <p className="mb-2 text-sm font-medium text-muted-foreground">{backOffice.name}</p>
        <h1 className="text-3xl leading-tight font-semibold">{backOffice.forgotPassword}</h1>
        <p className="mt-3 text-muted-foreground">{forgotPassword.description}</p>
        <ForgotPasswordForm
          emailLabel={backOffice.email}
          invalidEmail={backOffice.invalidEmail}
          labels={forgotPassword}
        />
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
