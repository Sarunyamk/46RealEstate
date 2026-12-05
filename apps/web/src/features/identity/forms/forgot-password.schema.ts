import type { RequestPasswordResetData } from "@46/api-client";
import { z } from "zod";
import { workEmailSchema } from "./work-email.schema";

export function forgotPasswordSchema(invalidEmail: string) {
  return z.object({ email: workEmailSchema(invalidEmail) }) satisfies z.ZodType<
    RequestPasswordResetData["body"]
  >;
}
