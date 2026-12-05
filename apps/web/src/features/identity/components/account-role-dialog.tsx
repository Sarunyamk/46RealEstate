"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { AccountRoleField } from "../forms/account-role-field";
import {
  accountRoleSelection,
  type BackOfficeAccountRole,
} from "../forms/account-role-selection.schema";
import { AccountActionDialog } from "./account-action-dialog";

export function AccountRoleDialog({
  userId,
  displayName,
  email,
  currentRoleLabel,
  availableRoles,
  invited,
}: {
  userId: string;
  displayName: string;
  email: string;
  currentRoleLabel: string;
  availableRoles: BackOfficeAccountRole[];
  invited: boolean;
}) {
  const { changeRole: labels, roles, create } = backOfficeMessages.accounts;
  const roleId = useId();
  const {
    control,
    register,
    reset,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(
      z.object({ role: accountRoleSelection(availableRoles, create.roleRequired) }),
    ),
    defaultValues: { role: "" },
    mode: "onChange",
  });
  const selected = useWatch({ control, name: "role" });
  const role = availableRoles.find((option) => option === selected);
  const request =
    isValid && role
      ? {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ role }),
        }
      : null;

  return (
    <AccountActionDialog
      displayName={displayName}
      requestPath={`/api/users/${encodeURIComponent(userId)}/role`}
      request={request}
      onOpen={() => reset()}
      labels={{ ...labels, description: invited ? labels.invitedDescription : labels.description }}
    >
      <p className="mb-2 text-sm wrap-anywhere text-muted-foreground">{email}</p>
      <p className="mb-3 text-sm text-muted-foreground">
        {labels.currentRole} <span className="font-medium text-foreground">{currentRoleLabel}</span>
      </p>
      <AccountRoleField
        id={roleId}
        label={labels.newRole}
        placeholder={create.chooseRole}
        roles={availableRoles}
        roleLabels={roles}
        registration={register("role")}
        error={errors.role}
      />
    </AccountActionDialog>
  );
}
