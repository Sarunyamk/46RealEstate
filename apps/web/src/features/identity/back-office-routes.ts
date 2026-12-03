import type { Locale } from "@/i18n/locales";

export function backOfficePath(locale: Locale) {
  return `/${locale}/back-office`;
}

export function signInPath(locale: Locale) {
  return `${backOfficePath(locale)}/sign-in`;
}
