export const SESSION_COOKIE = "__Host-46-session";
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;
export const MAX_SIGN_IN_BODY_BYTES = 8192;
