import "server-only";
import { getLiveness } from "@46/api-client";
import { z } from "zod";

const environment = z.object({
  NEST_API_URL: z.url({ protocol: /^https?$/ }).default("http://127.0.0.1:4000"),
});

export async function getApiLiveness() {
  const { NEST_API_URL } = environment.parse(process.env);
  try {
    const result = await getLiveness({
      baseUrl: NEST_API_URL,
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    return result.response?.ok === true && result.data?.status === "ok";
  } catch {
    return false;
  }
}
