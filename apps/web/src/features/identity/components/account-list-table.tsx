import type { ListUsersResponse } from "@46/api-client";
import { Table } from "@46/ui/table";
import { TableBody } from "@46/ui/table-body";
import { TableCell } from "@46/ui/table-cell";
import { TableHead } from "@46/ui/table-head";
import { TableHeader } from "@46/ui/table-header";
import { TableRow } from "@46/ui/table-row";
import type { Locale } from "@/i18n/locales";
import type { MessageCatalog } from "@/i18n/message-catalog";

export function AccountListTable({
  items,
  labels,
  locale,
}: {
  items: ListUsersResponse["items"];
  labels: MessageCatalog["accounts"];
  locale: Locale;
}) {
  const roles: Readonly<Record<string, string>> = labels.roles;
  const dates = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  });
  const headings = [
    labels.account,
    labels.role,
    labels.statusLabel,
    labels.createdAt,
    labels.updatedAt,
  ];
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
      <Table scrollLabel={labels.heading} aria-label={labels.heading} className="min-w-180">
        <TableHeader className="bg-muted">
          <TableRow>
            {headings.map((heading) => (
              <TableHead key={heading} className="px-4" scope="col">
                {heading}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map(({ id, displayName, email, role, status, createdAt, updatedAt }) => (
            <TableRow key={id}>
              <TableCell className="px-4 py-3 whitespace-normal">
                <span className="block font-medium wrap-anywhere">{displayName}</span>
                <span className="block text-muted-foreground wrap-anywhere">{email}</span>
              </TableCell>
              <TableCell className="px-4">
                {Object.hasOwn(roles, role) ? roles[role] : role}
              </TableCell>
              <TableCell className="px-4">{labels.status[status]}</TableCell>
              <TableCell className="px-4">
                <time dateTime={createdAt}>{dates.format(new Date(createdAt))}</time>
              </TableCell>
              <TableCell className="px-4">
                <time dateTime={updatedAt}>{dates.format(new Date(updatedAt))}</time>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
