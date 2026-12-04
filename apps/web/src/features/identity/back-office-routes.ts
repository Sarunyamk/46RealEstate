import { backOfficeLocale } from "@/i18n/locales";
import type { AccountStatus } from "./account-list-query";

export const backOfficePath = `/${backOfficeLocale}/back-office`;

export const signInPath = `${backOfficePath}/sign-in`;

export function accountListPath(status?: AccountStatus, page = 1) {
  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (page > 1) query.set("page", String(page));
  const path = `${backOfficePath}/users`;
  return query.size ? `${path}?${query}` : path;
}
