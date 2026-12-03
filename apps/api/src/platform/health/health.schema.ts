import { z } from "zod";

export const livenessResponseSchema = z.object({ status: z.literal("ok") });
export const readinessResponseSchema = z.object({ status: z.literal("ready") });
