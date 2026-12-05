import { z } from "zod";

export function workEmailSchema(invalidEmail: string) {
  return z
    .string()
    .trim()
    .pipe(z.email({ error: invalidEmail }));
}
