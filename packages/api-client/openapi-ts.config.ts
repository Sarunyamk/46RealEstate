import { defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
  input: process.env.OPENAPI_INPUT ?? "../../apps/api/openapi.json",
  output: process.env.OPENAPI_CLIENT_OUTPUT ?? "src/generated",
  plugins: ["@hey-api/typescript", "@hey-api/client-fetch", "@hey-api/sdk"],
});
