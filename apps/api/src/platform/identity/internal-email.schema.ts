import { z } from "zod";
import { INTERNAL_EMAIL_MAX_LENGTH } from "./internal-email.js";

export const internalEmailSchema = z.string().trim().pipe(z.email().max(INTERNAL_EMAIL_MAX_LENGTH));
