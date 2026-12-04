"use client";

import { Button } from "@46/ui/button";
import { FieldError } from "@46/ui/field-error";
import { signInPath } from "@/features/identity/back-office-routes";
import { useAuthAction } from "@/features/identity/hooks/use-auth-action";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";

export function SignOutButton({ labels }: { labels: BackOfficeMessages["backOffice"] }) {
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
        submit(endpoint, signInPath, {});
      }}
    >
      {error && <FieldError>{labels[error]}</FieldError>}
      <Button type="submit" disabled={pending}>
        {pending ? labels.pending : labels.signOut}
      </Button>
    </form>
  );
}
