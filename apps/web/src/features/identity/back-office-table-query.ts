import { z } from "zod";
import { backOfficePageSizes, defaultBackOfficePageSize } from "./back-office-table.constants";

const positiveIntegerParam = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.int());

export const backOfficePageQuery = {
  page: positiveIntegerParam.optional(),
  pageSize: positiveIntegerParam
    .pipe(z.literal(backOfficePageSizes))
    .default(defaultBackOfficePageSize),
};
