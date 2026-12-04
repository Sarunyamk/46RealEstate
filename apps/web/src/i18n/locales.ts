export const localeNames = {
  th: "ภาษาไทย",
  en: "English",
} as const;

export type Locale = keyof typeof localeNames;
export const supportedLocales = Object.keys(localeNames).filter(isLocale);
export const defaultLocale: Locale = "th";
export const backOfficeLocale = "th" satisfies Locale;

export function isLocale(locale: string): locale is Locale {
  return Object.hasOwn(localeNames, locale);
}
