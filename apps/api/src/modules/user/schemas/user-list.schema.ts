import { z } from "zod";
import {
  INTERNAL_USER_STATUSES,
  MANAGED_ACCOUNT_STATUSES,
  USER_LIST_MAX_PAGE,
} from "../user.constants.js";
import { managedAccountRoleSchema } from "./account-role.schema.js";

export const userListStatusSchema = z.enum(INTERNAL_USER_STATUSES);
export const userListPageSchema = z.number().int().min(1).max(USER_LIST_MAX_PAGE).default(1);
export const userListPageSizeSchema = z.number().int().min(1).max(100).default(20);

const pageNumberParam = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .optional();

export const userListQuerySchema = z.strictObject({
  status: userListStatusSchema.optional(),
  page: pageNumberParam.pipe(userListPageSchema),
  pageSize: pageNumberParam.pipe(userListPageSizeSchema),
});

export type UserListRequest = z.infer<typeof userListQuerySchema>;

export const userListResponseSchema = z.object({
  items: z.array(
    z.object({
      id: z.uuid(),
      displayName: z.string(),
      email: z.email(),
      status: userListStatusSchema,
      role: z.string(),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
      availableStatus: z.enum(MANAGED_ACCOUNT_STATUSES).optional(),
      canManagePropertySchemaGrant: z.literal(true).optional(),
      availableRoles: z.array(managedAccountRoleSchema).optional(),
      canIssueInvitation: z.literal(true).optional(),
      cancellableInvitationId: z.uuid().optional(),
    }),
  ),
  page: userListPageSchema,
  pageSize: userListPageSizeSchema,
  creatableRoles: z.array(managedAccountRoleSchema),
  totalItems: z
    .number()
    .int()
    .nonnegative()
    .describe("Count of accounts matching the filter and caller's visibility."),
  totalPages: z
    .number()
    .int()
    .min(0)
    .max(USER_LIST_MAX_PAGE)
    .describe(
      "Number of accessible pages at the requested page size. Zero when no accounts match.",
    ),
  hasNextPage: z.boolean(),
});
