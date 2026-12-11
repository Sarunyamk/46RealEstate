export const INVITATION_LIFETIME_MS = 24 * 60 * 60 * 1000;
export const PASSWORD_RESET_LIFETIME_MS = 30 * 60 * 1000;
export const ACCOUNT_LINK_TOKEN_BYTES = 32;
export const ACCOUNT_LINK_TOKEN_LENGTH = Math.ceil((ACCOUNT_LINK_TOKEN_BYTES * 8) / 6);
export const ACCOUNT_LINK_ATTEMPT_LIMITS = {
  windowMs: 60_000,
  perKey: 5,
  perProcess: 120,
  concurrent: 4,
} as const;
export const ACCOUNT_STATUS_CAPABILITY = "user.status.manage";
export const ACCOUNT_ROLE_CAPABILITY = "user.role.manage";
export const USER_GRANT_MANAGE_CAPABILITY = "user.grant.manage";
export const PROPERTY_SCHEMA_GRANT_MODES = ["DEFAULT", "DENY"] as const;
export const USER_GRANT_OVERRIDES = ["DEFAULT", "ALLOW", "DENY"] as const;
export const ACCOUNT_CREATE_CAPABILITY = "user.account.create";
export const INVITATION_ISSUE_CAPABILITY = "user.invitation.issue";
export const INVITATION_CANCEL_CAPABILITY = "user.invitation.cancel";
export const USER_LIST_CAPABILITY = "user.list.read";
export const MANAGED_ACCOUNT_STATUSES = ["ACTIVE", "DISABLED"] as const;
export const INTERNAL_USER_STATUSES = ["INVITED", ...MANAGED_ACCOUNT_STATUSES] as const;
export const STAFF_ACCOUNT_ROLES = ["manager", "agent"] as const;
export const MANAGED_ACCOUNT_ROLES = ["admin", ...STAFF_ACCOUNT_ROLES] as const;
export const ACCOUNT_DISPLAY_NAME_MAX_LENGTH = 160;
export const USER_LIST_MAX_PAGE = 1000;
export const ACCOUNT_MANAGEMENT_AUDIT_ACTIONS = {
  created: "user.account.created",
  invitationIssued: "user.invitation.issued",
  invitationCancelled: "user.invitation.cancelled",
  deactivated: "user.deactivated",
  reactivated: "user.reactivated",
  roleChanged: "user.role.changed",
  grantChanged: "user.grant.changed",
} as const;
export const PASSWORD_RESET_AUDIT_ACTIONS = {
  requested: "user.password.reset.requested",
  completed: "user.password.reset",
} as const;
