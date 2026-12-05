import type { ChangeAccountRoleData } from "@46/api-client";
import { z } from "zod";

export type BackOfficeAccountRole = ChangeAccountRoleData["body"]["role"];

export function accountRoleSelection(roles: readonly BackOfficeAccountRole[], message: string) {
  return z.string().pipe(z.enum(roles, { error: message }));
}
