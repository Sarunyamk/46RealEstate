import Link from "next/link";
import { redirect } from "next/navigation";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { readBackOfficeUsers } from "@/server/api/users";
import { accountListPath, signInPath } from "../back-office-routes";
import { AccountCreateForm } from "../forms/account-create-form";
import { BackOfficeWorkspace } from "./back-office-workspace";

export async function AccountCreateScreen() {
  const { accounts } = backOfficeMessages;
  const labels = accounts.create;
  const result = await readBackOfficeUsers({ pageSize: 1 });
  if (result.status === "signed-out") redirect(signInPath);
  const roles = result.status === "ok" ? result.data.creatableRoles : [];
  const error =
    result.status === "forbidden" || result.status === "ok" ? labels.forbidden : labels.unavailable;

  return (
    <BackOfficeWorkspace active="users">
      <section className="grid w-full max-w-xl gap-5">
        <header>
          <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">{labels.heading}</h1>
          <p className="mt-2 text-muted-foreground">{labels.description}</p>
        </header>
        {roles.length ? (
          <AccountCreateForm roles={roles} labels={labels} roleLabels={accounts.roles} />
        ) : (
          <div className="rounded-xl border border-border bg-card p-5">
            <p role="alert">{error}</p>
            <Link
              href={accountListPath()}
              className="mt-2 inline-flex min-h-11 items-center text-sm underline"
            >
              {labels.cancel}
            </Link>
          </div>
        )}
      </section>
    </BackOfficeWorkspace>
  );
}
