import Link from "next/link";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import {
  forgotPasswordPath,
  invitationSuccessPath,
  passwordResetSuccessPath,
  signInPath,
} from "../back-office-routes";
import { PasswordLinkForm } from "../forms/password-link-form";
import { BackOfficePanel } from "./back-office-panel";

const screenConfig = {
  invitation: {
    labels: backOfficeMessages.invitation,
    endpoint: "/api/auth/accept-invitation",
    successPath: invitationSuccessPath,
  },
  "reset-password": {
    labels: backOfficeMessages.resetPassword,
    endpoint: "/api/auth/password-reset/complete",
    successPath: passwordResetSuccessPath,
  },
};

export function PasswordLinkScreen({ mode }: { mode: keyof typeof screenConfig }) {
  const { backOffice } = backOfficeMessages;
  const config = screenConfig[mode];
  const { labels } = config;
  return (
    <main className="grid min-h-dvh px-5 py-10">
      <BackOfficePanel>
        <p className="mb-2 text-sm font-medium text-muted-foreground">{backOffice.name}</p>
        <h1 className="text-3xl leading-tight font-semibold">{labels.heading}</h1>
        <p className="mt-3 text-muted-foreground">{labels.description}</p>
        <PasswordLinkForm {...config} fieldPrefix={mode} />
        <div className="mt-3 flex flex-wrap gap-x-5">
          <Link href={signInPath} className="inline-flex min-h-11 items-center text-sm underline">
            {backOffice.signIn}
          </Link>
          {mode === "reset-password" && (
            <Link
              href={forgotPasswordPath}
              className="inline-flex min-h-11 items-center text-sm underline"
            >
              {backOffice.forgotPassword}
            </Link>
          )}
        </div>
      </BackOfficePanel>
    </main>
  );
}
