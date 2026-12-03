import type { LoginData } from "@46/api-client";

export const signInFields = [
  { name: "email", type: "email", autoComplete: "username" },
  { name: "password", type: "password", autoComplete: "current-password" },
] as const satisfies readonly {
  name: keyof LoginData["body"];
  type: "email" | "password";
  autoComplete: "username" | "current-password";
}[];
