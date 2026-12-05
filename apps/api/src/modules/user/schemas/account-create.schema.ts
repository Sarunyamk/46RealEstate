import { z } from "zod";
import { internalEmailSchema } from "#api/platform/identity/internal-email.schema";
import { ACCOUNT_DISPLAY_NAME_MAX_LENGTH, MANAGED_ACCOUNT_ROLES } from "../user.constants.js";

export const accountCreateRoleSchema = z.enum(MANAGED_ACCOUNT_ROLES);

export const accountCreateRequestSchema = z.strictObject({
  displayName: z.string().trim().min(1).max(ACCOUNT_DISPLAY_NAME_MAX_LENGTH),
  email: internalEmailSchema,
  role: accountCreateRoleSchema,
});

export const accountCreateResponseSchema = z.strictObject({ id: z.uuid() });

export type AccountCreateRequest = z.infer<typeof accountCreateRequestSchema>;
