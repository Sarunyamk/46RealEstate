import { z } from "zod";
import { internalEmailSchema } from "#api/platform/identity/internal-email.schema";
import { ACCOUNT_DISPLAY_NAME_MAX_LENGTH } from "../user.constants.js";
import { managedAccountRoleSchema } from "./account-role.schema.js";

export const accountCreateRequestSchema = z.strictObject({
  displayName: z.string().trim().min(1).max(ACCOUNT_DISPLAY_NAME_MAX_LENGTH),
  email: internalEmailSchema,
  role: managedAccountRoleSchema,
});

export const accountCreateResponseSchema = z.strictObject({ id: z.uuid() });

export type AccountCreateRequest = z.infer<typeof accountCreateRequestSchema>;
