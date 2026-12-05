import { backOfficeLocale } from "@/i18n/locales";
import { defaultAccountPageSize } from "./account-list.constants";
import type { AccountStatus } from "./account-list-query";

export const backOfficePath = `/${backOfficeLocale}/back-office`;

export const signInPath = `${backOfficePath}/sign-in`;
export const forgotPasswordPath = `${backOfficePath}/forgot-password`;
export const createAccountPath = `${backOfficePath}/users/new`;
export const invitationSuccessPath = `${signInPath}?invitation=accepted`;
export const passwordResetSuccessPath = `${signInPath}?passwordReset=complete`;

export function accountListPath({
  status,
  page = 1,
  pageSize = defaultAccountPageSize,
}: { status?: AccountStatus | undefined; page?: number; pageSize?: number } = {}) {
  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (page > 1) query.set("page", String(page));
  if (pageSize !== defaultAccountPageSize) query.set("pageSize", String(pageSize));
  const path = `${backOfficePath}/users`;
  return query.size ? `${path}?${query}` : path;
}

export const accountCreatedPath = `${accountListPath({ status: "INVITED" })}&created=1`;
