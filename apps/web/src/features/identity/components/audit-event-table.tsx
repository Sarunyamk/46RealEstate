import type { ListAuditEventsResponse } from "@46/api-client";
import { Table } from "@46/ui/table";
import { TableBody } from "@46/ui/table-body";
import { TableCell } from "@46/ui/table-cell";
import { TableHead } from "@46/ui/table-head";
import { TableHeader } from "@46/ui/table-header";
import { TableRow } from "@46/ui/table-row";
import { backOfficeLocale } from "@/i18n/locales";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";

const numbers = new Intl.NumberFormat(backOfficeLocale);
const dates = new Intl.DateTimeFormat(backOfficeLocale, {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});
const resultStyle = {
  SUCCEEDED: "bg-success/10 text-success",
  DENIED: "bg-warning/10 text-warning",
  FAILED: "bg-destructive/10 text-destructive",
} satisfies Record<ListAuditEventsResponse["items"][number]["result"], string>;

export function AuditEventTable({
  items,
  rowOffset,
}: {
  items: ListAuditEventsResponse["items"];
  rowOffset: number;
}) {
  const { audit, accounts } = backOfficeMessages;
  const actions: Readonly<Partial<Record<string, string>>> = audit.actions;
  const roles: Readonly<Partial<Record<string, string>>> = accounts.roles;
  const headings = [
    audit.rowNumber,
    audit.action,
    audit.actor,
    audit.target,
    audit.occurredAt,
    audit.result,
  ];

  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
      <Table scrollLabel={audit.heading} aria-label={audit.heading} className="min-w-220">
        <TableHeader className="bg-muted">
          <TableRow className="border-border">
            {headings.map((heading) => (
              <TableHead key={heading} scope="col" className="px-4">
                {heading}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map(
            (
              { id, action, actorDisplayName, actorRoleKey, targetDisplayName, occurredAt, result },
              index,
            ) => (
              <TableRow key={id} className="border-border">
                <TableCell className="px-4 py-3 tabular-nums text-muted-foreground">
                  {numbers.format(rowOffset + index + 1)}
                </TableCell>
                <TableCell className="px-4 py-3 font-medium">
                  {actions[action] ?? audit.unknownAction}
                </TableCell>
                <TableCell className="max-w-56 px-4 py-3 whitespace-normal wrap-anywhere">
                  <span className="font-medium">{actorDisplayName ?? audit.unknownActor}</span>
                  {actorRoleKey && (
                    <span className="block text-sm text-muted-foreground">
                      {roles[actorRoleKey] ?? accounts.otherRole}
                    </span>
                  )}
                </TableCell>
                <TableCell className="max-w-56 px-4 py-3 whitespace-normal wrap-anywhere">
                  {targetDisplayName ?? audit.unknownTarget}
                </TableCell>
                <TableCell className="px-4 py-3">
                  <time dateTime={occurredAt}>{dates.format(new Date(occurredAt))}</time>
                </TableCell>
                <TableCell className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-sm ${resultStyle[result]}`}>
                    {audit.results[result]}
                  </span>
                </TableCell>
              </TableRow>
            ),
          )}
        </TableBody>
      </Table>
    </div>
  );
}
