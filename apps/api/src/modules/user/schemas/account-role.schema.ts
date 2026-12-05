import { z } from "zod";
import { MANAGED_ACCOUNT_ROLES } from "../user.constants.js";

export const managedAccountRoleSchema = z.enum(MANAGED_ACCOUNT_ROLES);
export const accountRoleRequestSchema = z.strictObject({ role: managedAccountRoleSchema });
export type AccountRoleRequest = z.infer<typeof accountRoleRequestSchema>;
