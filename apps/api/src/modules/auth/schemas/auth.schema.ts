import { z } from "zod";
import { PASSWORD_MAX_BYTES } from "../../../platform/password-hasher/password.constants.js";
import { SESSION_TOKEN_PATTERN } from "../auth.constants.js";

export const loginRequestSchema = z.strictObject({
  email: z.email().max(254),
  password: z.string().min(1).max(PASSWORD_MAX_BYTES),
});

export const sessionResponseSchema = z.strictObject({
  expiresAt: z.iso.datetime(),
});

export const loginResponseSchema = sessionResponseSchema.extend({
  token: z.string().regex(SESSION_TOKEN_PATTERN),
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;
