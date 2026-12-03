import "server-only";
import { z } from "zod";

const environment = z.object({
  NEST_API_URL: z.url({ protocol: /^https?$/ }).default("http://127.0.0.1:4000"),
});

export function getNestApiOptions() {
  return {
    baseUrl: environment.parse(process.env).NEST_API_URL,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(2500),
  } as const;
}
