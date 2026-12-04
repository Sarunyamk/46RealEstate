export const INVITATION_LIFETIME_MS = 24 * 60 * 60 * 1000;
export const PASSWORD_RESET_LIFETIME_MS = 30 * 60 * 1000;
export const ACCOUNT_LINK_TOKEN_BYTES = 32;
export const ACCOUNT_STATUS_CAPABILITY = "user.status.manage";
export const MANAGED_ACCOUNT_STATUSES = ["ACTIVE", "DISABLED"] as const;
