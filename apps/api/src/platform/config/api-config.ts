import { registerAs } from "@nestjs/config";
import { z } from "zod";

const environment = z.object({
  APP_ENV: z.enum(["development", "test", "staging", "production"]).optional(),
  API_HOST: z.string().min(1).default("127.0.0.1"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }).optional(),
});

export function readApiConfig(input: NodeJS.ProcessEnv) {
  const result = environment.safeParse(input);
  if (!result.success)
    throw new Error(
      "Invalid API configuration: " +
        result.error.issues.map(({ path }) => path.join(".")).join(", "),
    );
  const values = result.data;
  const appEnv = values.APP_ENV ?? (input.NODE_ENV === "production" ? "production" : "development");
  if ((appEnv === "production" || appEnv === "staging") && !values.DATABASE_URL)
    throw new Error("DATABASE_URL is required");
  return { appEnv, host: values.API_HOST, port: values.API_PORT, databaseUrl: values.DATABASE_URL };
}

export const apiConfig = registerAs("api", () => readApiConfig(process.env));
export type ApiConfig = ReturnType<typeof readApiConfig>;
