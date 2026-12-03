"use client";

import { Button } from "@46/ui/button";
import { FieldError } from "@46/ui/field-error";
import { signInPath } from "@/features/identity/back-office-routes";
import { useAuthAction } from "@/features/identity/hooks/use-auth-action";
import type { Locale } from "@/i18n/locales";
import type { MessageCatalog } from "@/i18n/message-catalog";

export function SignOutButton({
  locale,
  labels,
}: {
  locale: Locale;
  labels: MessageCatalog["backOffice"];
}) {
  const { pending, error, submit } = useAuthAction();
  const endpoint = "/api/auth/logout";
  return (
    <form
      className="mt-6 grid gap-4"
      method="post"
      action={endpoint}
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        submit(endpoint, signInPath(locale), {});
      }}
    >
      {error && <FieldError>{labels[error]}</FieldError>}
      <Button type="submit" disabled={pending}>
        {pending ? labels.pending : labels.signOut}
      </Button>
    </form>
  );
}
