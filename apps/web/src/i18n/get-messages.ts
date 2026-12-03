import "server-only";
import type { Locale } from "./locales";
import type { MessageCatalog } from "./message-catalog";

const loadMessages = {
  th: async () => (await import("./messages/th")).th,
  en: async () => (await import("./messages/en")).en,
} satisfies Record<Locale, () => Promise<MessageCatalog>>;

export function getMessages(locale: Locale) {
  return loadMessages[locale]();
}
