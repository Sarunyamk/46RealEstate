import { z } from "zod";
import { MANAGED_ACCOUNT_STATUSES } from "../user.constants.js";

export const accountStatusRequestSchema = z.strictObject({
  status: z.enum(MANAGED_ACCOUNT_STATUSES),
});

export type AccountStatusRequest = z.infer<typeof accountStatusRequestSchema>;
