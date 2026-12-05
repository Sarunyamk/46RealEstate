import { z } from "zod";
import { internalEmailSchema } from "#api/platform/identity/internal-email.schema";

export const passwordResetRequestSchema = z.strictObject({
  email: internalEmailSchema,
});

export type PasswordResetRequest = z.infer<typeof passwordResetRequestSchema>;
