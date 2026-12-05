import type { ListUsersData } from "@46/api-client";
import { z } from "zod";
import { backOfficePageQuery } from "./back-office-table-query";

export type AccountStatus = NonNullable<NonNullable<ListUsersData["query"]>["status"]>;

export const accountStatuses = [
  "INVITED",
  "ACTIVE",
  "DISABLED",
] as const satisfies readonly AccountStatus[];

export const accountListQuerySchema = z.object({
  status: z.enum(accountStatuses).optional(),
  ...backOfficePageQuery,
});
