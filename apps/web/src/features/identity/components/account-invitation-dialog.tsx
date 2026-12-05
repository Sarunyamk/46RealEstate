import { formatInvitationRecipient, type BackOfficeMessages } from "@/i18n/messages/back-office/th";
import { AccountActionDialog } from "./account-action-dialog";

export function AccountInvitationDialog({
  userId,
  displayName,
  email,
  labels,
}: {
  userId: string;
  displayName: string;
  email: string;
  labels: BackOfficeMessages["accounts"]["issueInvitation"];
}) {
  return (
    <AccountActionDialog
      displayName={displayName}
      requestPath={`/api/users/${encodeURIComponent(userId)}/invitations`}
      request={{ method: "POST" }}
      labels={{ ...labels, description: formatInvitationRecipient(email) }}
    />
  );
}
