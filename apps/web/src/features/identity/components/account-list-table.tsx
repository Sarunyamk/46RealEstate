import type { ListUsersResponse } from "@46/api-client";
import { Table } from "@46/ui/table";
import { TableBody } from "@46/ui/table-body";
import { TableCell } from "@46/ui/table-cell";
import { TableHead } from "@46/ui/table-head";
import { TableHeader } from "@46/ui/table-header";
import { TableRow } from "@46/ui/table-row";
import { backOfficeLocale } from "@/i18n/locales";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";
import { AccountInvitationCancellationDialog } from "./account-invitation-cancellation-dialog";
import { AccountInvitationDialog } from "./account-invitation-dialog";
import { AccountRoleDialog } from "./account-role-dialog";
import { AccountStatusDialog } from "./account-status-dialog";
import { AccountSchemaGrantDialog } from "./account-schema-grant-dialog";

const statusStyles = {
  ACTIVE: "bg-success/10 text-success",
  INVITED: "bg-warning/10 text-warning",
  DISABLED: "bg-muted text-muted-foreground",
} satisfies Record<ListUsersResponse["items"][number]["status"], string>;

export function AccountListTable({
  items,
  labels,
  rowOffset,
}: {
  items: ListUsersResponse["items"];
  labels: BackOfficeMessages["accounts"];
  rowOffset: number;
}) {
  const roles = new Map(Object.entries(labels.roles));
  const hasActions = items.some(
    ({
      availableStatus,
      availableRoles,
      canIssueInvitation,
      cancellableInvitationId,
      canManagePropertySchemaGrant,
    }) =>
      availableStatus !== undefined ||
      Boolean(availableRoles?.length) ||
      canIssueInvitation ||
      canManagePropertySchemaGrant ||
      cancellableInvitationId !== undefined,
  );
  const numbers = new Intl.NumberFormat(backOfficeLocale);
  const dates = new Intl.DateTimeFormat(backOfficeLocale, {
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
      <Table scrollLabel={labels.heading} aria-label={labels.heading} className="min-w-190">
        <TableHeader className="bg-muted">
          <TableRow className="border-border">
            <TableHead className="w-16 px-4 text-center" scope="col">
              {labels.rowNumber}
            </TableHead>
            {headings.map((heading) => (
              <TableHead key={heading} className="px-4" scope="col">
                {heading}
              </TableHead>
            ))}
            {hasActions && (
              <TableHead
                className="sticky end-0 z-10 border-s border-border bg-muted px-4 lg:static lg:border-s-0"
                scope="col"
              >
                {labels.actions.heading}
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map(
            (
              {
                id,
                displayName,
                email,
                role,
                status,
                createdAt,
                updatedAt,
                availableStatus,
                availableRoles,
                canIssueInvitation,
                canManagePropertySchemaGrant,
                cancellableInvitationId,
              },
              index,
            ) => (
              <TableRow key={id} className="border-border">
                <TableCell className="px-4 text-center tabular-nums text-muted-foreground">
                  {numbers.format(rowOffset + index + 1)}
                </TableCell>
                <TableCell className="px-4 py-3 whitespace-normal">
                  <span className="block font-medium wrap-anywhere">{displayName}</span>
                  <span className="block text-muted-foreground wrap-anywhere">{email}</span>
                </TableCell>
                <TableCell className="px-4">{roles.get(role) ?? labels.otherRole}</TableCell>
                <TableCell className="px-4">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 font-medium ${statusStyles[status]}`}
                  >
                    {labels.status[status]}
                  </span>
                </TableCell>
                <TableCell className="px-4">
                  <time dateTime={createdAt}>{dates.format(new Date(createdAt))}</time>
                </TableCell>
                <TableCell className="px-4">
                  <time dateTime={updatedAt}>{dates.format(new Date(updatedAt))}</time>
                </TableCell>
                {hasActions && (
                  <TableCell className="sticky end-0 border-s border-border bg-card px-4 lg:static lg:border-s-0">
                    <div className="grid justify-items-start gap-2">
                      {canManagePropertySchemaGrant && (
                        <AccountSchemaGrantDialog
                          userId={id}
                          displayName={displayName}
                          email={email}
                        />
                      )}
                      {availableRoles?.length ? (
                        <AccountRoleDialog
                          userId={id}
                          displayName={displayName}
                          email={email}
                          currentRoleLabel={roles.get(role) ?? labels.otherRole}
                          availableRoles={availableRoles}
                          invited={status === "INVITED"}
                        />
                      ) : null}
                      {availableStatus && (
                        <AccountStatusDialog
                          userId={id}
                          displayName={displayName}
                          status={availableStatus}
                          labels={labels.actions}
                        />
                      )}
                      {canIssueInvitation && (
                        <AccountInvitationDialog
                          userId={id}
                          displayName={displayName}
                          email={email}
                          labels={labels.issueInvitation}
                        />
                      )}
                      {cancellableInvitationId && (
                        <AccountInvitationCancellationDialog
                          userId={id}
                          invitationId={cancellableInvitationId}
                          displayName={displayName}
                          email={email}
                          labels={labels.cancelInvitation}
                        />
                      )}
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ),
          )}
        </TableBody>
      </Table>
    </div>
  );
}
