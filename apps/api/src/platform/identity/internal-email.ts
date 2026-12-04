export const INTERNAL_EMAIL_MAX_LENGTH = 254;

export function normalizeInternalEmail(email: string) {
  return email.trim().toLowerCase();
}
