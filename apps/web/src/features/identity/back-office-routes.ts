import type { Locale } from "@/i18n/locales";
import type { AccountStatus } from "./account-list-query";

export function backOfficePath(locale: Locale) {
  return `/${locale}/back-office`;
}

export function signInPath(locale: Locale) {
  return `${backOfficePath(locale)}/sign-in`;
}

export function accountListPath(locale: Locale, status?: AccountStatus, page = 1) {
  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (page > 1) query.set("page", String(page));
  const path = `${backOfficePath(locale)}/users`;
  return query.size ? `${path}?${query}` : path;
}
