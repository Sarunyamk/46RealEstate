import "server-only";
import { getLiveness } from "@46/api-client";
import { getNestApiOptions } from "./config";

export async function getApiLiveness() {
  const options = getNestApiOptions();
  try {
    const result = await getLiveness(options);
    return result.response?.ok === true && result.data?.status === "ok";
  } catch {
    return false;
  }
}
