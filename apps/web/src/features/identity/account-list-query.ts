import type { ListUsersData } from "@46/api-client";
import { z } from "zod";
import { accountPageSizes, defaultAccountPageSize } from "./account-list.constants";

export type AccountStatus = NonNullable<NonNullable<ListUsersData["query"]>["status"]>;

export const accountStatuses = [
  "INVITED",
  "ACTIVE",
  "DISABLED",
] as const satisfies readonly AccountStatus[];

const positiveIntegerParam = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.int());

const accountPageSizeSchema = positiveIntegerParam.pipe(z.literal(accountPageSizes));

export const accountListQuerySchema = z.object({
  status: z.enum(accountStatuses).optional(),
  page: positiveIntegerParam.optional(),
  pageSize: accountPageSizeSchema.default(defaultAccountPageSize),
});
