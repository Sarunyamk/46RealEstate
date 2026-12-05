import { z } from "zod";
import { PASSWORD_MAX_BYTES } from "#api/platform/password-hasher/password.constants";
import { ACCOUNT_LINK_TOKEN_LENGTH } from "../user.constants.js";

export const invitationAcceptanceSchema = z.strictObject({
  token: z.string().length(ACCOUNT_LINK_TOKEN_LENGTH),
  password: z.string().min(1).max(PASSWORD_MAX_BYTES),
});

export type InvitationAcceptanceRequest = z.infer<typeof invitationAcceptanceSchema>;
