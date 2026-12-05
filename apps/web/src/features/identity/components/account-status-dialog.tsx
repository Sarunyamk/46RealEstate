import type { ChangeAccountStatusData } from "@46/api-client";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";
import { AccountActionDialog } from "./account-action-dialog";

export function AccountStatusDialog({
  userId,
  displayName,
  status,
  labels,
}: {
  userId: string;
  displayName: string;
  status: ChangeAccountStatusData["body"]["status"];
  labels: BackOfficeMessages["accounts"]["actions"];
}) {
  const { cancel, pending, forbidden, conflict, unavailable } = labels;
  const body: ChangeAccountStatusData["body"] = { status };
  return (
    <AccountActionDialog
      displayName={displayName}
      requestPath={`/api/users/${encodeURIComponent(userId)}/status`}
      request={{
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }}
      labels={{ ...labels[status], cancel, pending, forbidden, conflict, unavailable }}
      destructive={status === "DISABLED"}
    />
  );
}
