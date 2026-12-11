import { backOfficeLocale } from "@/i18n/locales";

const dates = new Intl.DateTimeFormat(backOfficeLocale, {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});

export function formatPropertySchemaDate(value: string) {
  return dates.format(new Date(value));
}
