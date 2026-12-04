import { getMessages } from "@/i18n/get-messages";
import type { Locale } from "@/i18n/locales";
import { SignInForm } from "@/features/identity/forms/sign-in-form";
import { BackOfficePanel } from "./back-office-panel";

export async function SignInScreen({
  locale,
  unavailable,
}: {
  locale: Locale;
  unavailable: boolean;
}) {
  const { backOffice } = await getMessages(locale);
  return (
    <BackOfficePanel>
      <p className="mb-2 text-sm font-medium text-primary">{backOffice.name}</p>
      <h1 className="text-3xl font-semibold">{backOffice.signIn}</h1>
      {unavailable && (
        <p className="mt-3 text-destructive" role="alert">
          {backOffice.unavailable}
        </p>
      )}
      <SignInForm locale={locale} labels={backOffice} />
    </BackOfficePanel>
  );
}
