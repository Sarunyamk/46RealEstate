export const messages = {
  th: {
    title: "46 Real Estate",
    heading: "พื้นที่สำหรับการเริ่มต้นครั้งใหม่",
    label: "โครงตั้งต้นเว็บไซต์",
    check: "ตรวจสอบการเชื่อมต่อ",
    connected: "เชื่อมต่อสำเร็จ",
    unavailable: "ยังเชื่อมต่อไม่ได้",
    switchLabel: "English",
    other: "en",
  },
  en: {
    title: "46 Real Estate",
    heading: "Room for a new beginning",
    label: "Website foundation",
    check: "Check connection",
    connected: "Connection available",
    unavailable: "Connection unavailable",
    switchLabel: "ภาษาไทย",
    other: "th",
  },
} as const;

export function isLocale(locale: string): locale is keyof typeof messages {
  return Object.hasOwn(messages, locale);
}
