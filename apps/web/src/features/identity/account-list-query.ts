import type { ListUsersData } from "@46/api-client";
import { z } from "zod";

export type AccountStatus = NonNullable<NonNullable<ListUsersData["query"]>["status"]>;

export const accountStatuses = [
  "INVITED",
  "ACTIVE",
  "DISABLED",
] as const satisfies readonly AccountStatus[];

export const accountListQuerySchema = z.object({
  status: z.enum(accountStatuses).optional(),
  page: z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.int())
    .optional(),
});
