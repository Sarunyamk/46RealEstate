import { backOfficeLocale } from "@/i18n/locales";
import type { AccountStatus } from "./account-list-query";
import { defaultBackOfficePageSize } from "./back-office-table.constants";

export const backOfficePath = `/${backOfficeLocale}/back-office`;

export const signInPath = `${backOfficePath}/sign-in`;
export const forgotPasswordPath = `${backOfficePath}/forgot-password`;
export const createAccountPath = `${backOfficePath}/users/new`;
export const auditEventsPath = `${backOfficePath}/audit-events`;
export const invitationSuccessPath = `${signInPath}?invitation=accepted`;
export const passwordResetSuccessPath = `${signInPath}?passwordReset=complete`;

export function backOfficeTablePath(
  path: string,
  { page = 1, pageSize = defaultBackOfficePageSize }: { page?: number; pageSize?: number } = {},
) {
  const [pathname, existingQuery] = path.split("?", 2);
  const query = new URLSearchParams(existingQuery);
  if (page > 1) query.set("page", String(page));
  if (pageSize !== defaultBackOfficePageSize) query.set("pageSize", String(pageSize));
  return query.size ? `${pathname}?${query}` : path;
}

export function accountListPath({
  status,
  ...pagination
}: { status?: AccountStatus | undefined; page?: number; pageSize?: number } = {}) {
  const route = `${backOfficePath}/users`;
  const path = status ? `${route}?status=${status}` : route;
  return backOfficeTablePath(path, pagination);
}

export const accountCreatedPath = `${accountListPath({ status: "INVITED" })}&created=1`;
