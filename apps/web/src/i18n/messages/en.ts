import type { MessageCatalog } from "@/i18n/message-catalog";

export const en = {
  header: {
    languageSwitcher: "Choose a language",
  },
  backOffice: {
    name: "Back Office",
    signIn: "Sign in",
    signOut: "Sign out",
    email: "Work email",
    password: "Password",
    invalidEmail: "Enter a valid work email.",
    passwordRequired: "Enter your password.",
    pending: "Please wait…",
    denied: "Check your email and password and try again.",
    rateLimited: "Too many attempts. Wait a minute and try again.",
    unavailable: "We couldn’t connect to Back Office. Try again shortly.",
    active: "You’re signed in.",
    retry: "Try again",
  },
  home: {
    heading: "Room for a new beginning",
    label: "Website foundation",
    connection: {
      check: "Check connection",
      connected: "Connection available",
      unavailable: "Connection unavailable",
    },
  },
} satisfies MessageCatalog;
