import { z } from "zod";
import { INTERNAL_EMAIL_MAX_LENGTH } from "#api/platform/identity/internal-email";

export const passwordResetRequestSchema = z.strictObject({
  email: z.string().trim().pipe(z.email().max(INTERNAL_EMAIL_MAX_LENGTH)),
});

export type PasswordResetRequest = z.infer<typeof passwordResetRequestSchema>;
