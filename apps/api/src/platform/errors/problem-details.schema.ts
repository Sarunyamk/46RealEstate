import { z } from "zod";

export const problemDetailsSchema = z.object({
  type: z.literal("about:blank"),
  title: z.string(),
  status: z.number().int(),
  code: z.string(),
  correlationId: z.uuid(),
});

export type ProblemDetails = z.infer<typeof problemDetailsSchema>;
