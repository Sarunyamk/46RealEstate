import {
  formatInvitationCancellation,
  type BackOfficeMessages,
} from "@/i18n/messages/back-office/th";
import { AccountActionDialog } from "./account-action-dialog";

export function AccountInvitationCancellationDialog({
  userId,
  invitationId,
  displayName,
  email,
  labels,
}: {
  userId: string;
  invitationId: string;
  displayName: string;
  email: string;
  labels: BackOfficeMessages["accounts"]["cancelInvitation"];
}) {
  return (
    <AccountActionDialog
      displayName={displayName}
      requestPath={`/api/users/${encodeURIComponent(userId)}/invitations/${encodeURIComponent(invitationId)}`}
      request={{ method: "DELETE" }}
      labels={{ ...labels, description: formatInvitationCancellation(email) }}
      destructive
    />
  );
}
