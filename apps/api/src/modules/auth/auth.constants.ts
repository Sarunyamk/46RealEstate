export const SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000;
export const SESSION_TOKEN_BYTES = 32;
const tokenLength = Math.ceil((SESSION_TOKEN_BYTES * 8) / 6);
export const SESSION_TOKEN_PATTERN = new RegExp(`^[A-Za-z0-9_-]{${tokenLength}}$`);

export const LOGIN_ATTEMPT_LIMITS = {
  windowMs: 60_000,
  perAccount: 5,
  perProcess: 120,
  concurrent: 4,
} as const;
