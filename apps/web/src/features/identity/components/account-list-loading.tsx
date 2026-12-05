import { Skeleton } from "@46/ui/skeleton";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { BackOfficeWorkspace } from "./back-office-workspace";

const placeholderRows = [1, 2, 3, 4, 5];

export function AccountListLoading() {
  const { accounts } = backOfficeMessages;

  return (
    <BackOfficeWorkspace active="users" showSignOut={false}>
      <p role="status" className="sr-only">
        {accounts.loading}
      </p>
      <section className="grid min-w-0 gap-6" aria-busy="true">
        <header>
          <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">{accounts.heading}</h1>
          <p className="mt-2 text-muted-foreground">{accounts.description}</p>
        </header>
        <div aria-hidden="true" className="grid min-w-0 gap-6">
          <div className="flex gap-2 rounded-xl border border-border bg-card p-3">
            <Skeleton className="h-11 w-20" />
            <Skeleton className="h-11 w-28" />
            <Skeleton className="h-11 w-22" />
          </div>
          <Skeleton className="h-12 w-full rounded-xl" />
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            {placeholderRows.map((row) => (
              <div
                key={row}
                className="flex min-h-16 items-center justify-between gap-3 border-b border-border px-4 last:border-b-0"
              >
                <Skeleton className="h-4 w-5 shrink-0" />
                <div className="grid flex-1 gap-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-full" />
                </div>
                <Skeleton className="h-6 w-16 rounded-full sm:w-22" />
                <Skeleton className="hidden h-9 w-20 sm:block" />
              </div>
            ))}
          </div>
          <Skeleton className="mx-auto h-11 w-full max-w-75 rounded-lg" />
        </div>
      </section>
    </BackOfficeWorkspace>
  );
}
