import { z } from "zod";
import type {
  ChangePropertySchemaGrantData,
  ReadPropertySchemaGrantResponse,
} from "@46/api-client";

export type AccountSchemaGrant = Pick<
  ReadPropertySchemaGrantResponse,
  "displayName" | "email" | "status" | "roleDefault" | "override" | "effective"
>;
export const accountSchemaGrantSelection = z.object({
  mode: z.string().pipe(
    z.enum(["DENY", "DEFAULT"] satisfies ChangePropertySchemaGrantData["body"]["mode"][], {
      error: "เลือกการตั้งค่าสิทธิ์",
    }),
  ),
});
