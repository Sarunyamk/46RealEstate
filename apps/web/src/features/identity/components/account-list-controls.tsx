import Link from "next/link";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";
import { accountStatuses, type AccountStatus } from "../account-list-query";
import { accountListPath } from "../back-office-routes";

export function AccountListControls({
  labels,
  status,
  pageSize,
}: {
  labels: BackOfficeMessages["accounts"];
  status: AccountStatus | undefined;
  pageSize: number;
}) {
  const filters = [
    { key: undefined, label: labels.all },
    ...accountStatuses.map((key) => ({ key, label: labels.status[key] })),
  ];

  return (
    <nav
      aria-label={labels.filter}
      className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-3"
    >
      {filters.map(({ key, label }) => (
        <Link
          key={key ?? "all"}
          prefetch={false}
          href={accountListPath({ status: key, pageSize })}
          aria-current={status === key ? "page" : undefined}
          className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
