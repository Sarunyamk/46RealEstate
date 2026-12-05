"use client";

import type { ListUsersResponse } from "@46/api-client";
import { Button } from "@46/ui/button";
import { FieldError } from "@46/ui/field-error";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";
import { accountCreatedPath, accountListPath } from "../back-office-routes";
import { useAuthAction } from "../hooks/use-auth-action";
import { accountCreateSchema } from "./account-create.schema";
import { AccountRoleField } from "./account-role-field";
import { CredentialField } from "./credential-field";

const endpoint = "/api/users";

function accountCreateError(status: number) {
  if (status === 403) return "forbidden";
  if (status === 409) return "conflict";
}

export function AccountCreateForm({
  roles,
  labels,
  roleLabels,
}: {
  roles: ListUsersResponse["creatableRoles"];
  labels: BackOfficeMessages["accounts"]["create"];
  roleLabels: BackOfficeMessages["accounts"]["roles"];
}) {
  const { pending, error, submit } = useAuthAction(accountCreateError);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(accountCreateSchema(roles, labels)),
    defaultValues: { displayName: "", email: "", role: "" },
  });
  const busy = pending || isSubmitting;

  return (
    <form
      method="post"
      action={endpoint}
      className="grid gap-5 rounded-xl border border-border bg-card p-5 sm:p-6"
      noValidate
      aria-busy={busy}
      onSubmit={handleSubmit((body) =>
        submit(
          endpoint,
          accountCreatedPath,
          {
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
          },
          201,
        ),
      )}
    >
      <CredentialField
        id="create-account-display-name"
        label={labels.displayName}
        type="text"
        autoComplete="name"
        registration={register("displayName")}
        error={errors.displayName}
      />
      <CredentialField
        id="create-account-email"
        label={labels.email}
        type="email"
        autoComplete="email"
        registration={register("email")}
        error={errors.email}
      />
      <AccountRoleField
        id="create-account-role"
        label={labels.role}
        placeholder={labels.chooseRole}
        roles={roles}
        roleLabels={roleLabels}
        registration={register("role")}
        error={errors.role}
      />
      {error && <FieldError>{labels[error]}</FieldError>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? labels.pending : labels.submit}
        </Button>
        <Link
          href={accountListPath()}
          className="inline-flex min-h-11 items-center px-2 text-sm underline"
        >
          {labels.cancel}
        </Link>
      </div>
    </form>
  );
}
