import { z } from "zod";
import { AUDIT_EVENT_MAX_PAGE, AUDIT_RESULTS } from "../audit.constants.js";

const positiveNumberParam = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .optional();
export const auditPageSchema = z.number().int().min(1).max(AUDIT_EVENT_MAX_PAGE).default(1);
export const auditPageSizeSchema = z.number().int().min(1).max(100).default(20);

export const auditEventListQuerySchema = z.strictObject({
  page: positiveNumberParam.pipe(auditPageSchema),
  pageSize: positiveNumberParam.pipe(auditPageSizeSchema),
});

export const auditEventListResponseSchema = z.object({
  items: z.array(
    z.object({
      id: z.uuid(),
      actorId: z.uuid().nullable(),
      actorDisplayName: z.string().nullable(),
      actorRoleKey: z.string().nullable(),
      targetId: z.uuid().nullable(),
      targetDisplayName: z.string().nullable(),
      action: z.string(),
      result: z.enum(AUDIT_RESULTS),
      occurredAt: z.iso.datetime(),
      createdAt: z.iso.datetime(),
    }),
  ),
  page: auditPageSchema,
  pageSize: auditPageSizeSchema,
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().min(0).max(AUDIT_EVENT_MAX_PAGE),
});
