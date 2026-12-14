import { Inject, Injectable } from "@nestjs/common";
import {
  INTERNAL_EMAIL_MAX_LENGTH,
  normalizeInternalEmail,
} from "#api/platform/identity/internal-email";
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from "#api/platform/password-hasher/interfaces/password-hasher.interface";
import {
  NEW_PASSWORD_MIN_CHARACTERS,
  PASSWORD_MAX_BYTES,
} from "#api/platform/password-hasher/password.constants";
import {
  ACCOUNT_LINK_DELIVERY,
  type AccountLinkDelivery,
} from "./interfaces/account-link-delivery.interface.js";
import {
  ACCOUNT_LINK_TOKENS,
  type AccountLinkPurpose,
  type AccountLinkTokens,
} from "./interfaces/account-link-tokens.interface.js";
import {
  USER_REPOSITORY,
  type AccountRoleChange,
  type AccountStatusChange,
  type AccountStatusTarget,
  type CapabilityContext,
  type CreateBackOfficeAccount,
  type InvitationAction,
  type InvitationCancellation,
  type ManagedAccountStatus,
  type ManagedAccountRole,
  type UserListQuery,
  type UserRepositoryPort,
} from "./interfaces/user-repository.interface.js";
import {
  ACCOUNT_STATUS_CAPABILITY,
  ACCOUNT_ROLE_CAPABILITY,
  ACCOUNT_CREATE_CAPABILITY,
  INVITATION_CANCEL_CAPABILITY,
  INVITATION_ISSUE_CAPABILITY,
  INVITATION_LIFETIME_MS,
  MANAGED_ACCOUNT_ROLES,
  PASSWORD_RESET_LIFETIME_MS,
  STAFF_ACCOUNT_ROLES,
  USER_LIST_CAPABILITY,
  USER_LIST_MAX_PAGE,
  USER_GRANT_MANAGE_CAPABILITY,
} from "./user.constants.js";
import { PROPERTY_SCHEMA_MANAGE_CAPABILITY } from "#api/modules/property-schema/property-schema.constants";
import { propertySchemaGrantRequestSchema } from "./schemas/property-schema-grant.schema.js";

function isStaffAccount(role: string): boolean {
  return STAFF_ACCOUNT_ROLES.some((staffRole) => staffRole === role);
}

function canManageTarget(actorRole: string, targetRole: string): boolean {
  return isStaffAccount(targetRole) || (actorRole === "superadmin" && targetRole === "admin");
}

function nextAccountStatus({
  status,
  hasPassword,
}: Pick<AccountStatusTarget, "status" | "hasPassword">): ManagedAccountStatus | undefined {
  if (status === "INVITED" || !hasPassword) return;
  return status === "ACTIVE" ? "DISABLED" : "ACTIVE";
}

interface PasswordLinkInput {
  token: string;
  password: string;
  correlationId: string;
}

@Injectable()
export class UserService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    @Inject(PASSWORD_HASHER) private readonly passwords: PasswordHasher,
    @Inject(ACCOUNT_LINK_TOKENS) private readonly accountLinks: AccountLinkTokens,
    @Inject(ACCOUNT_LINK_DELIVERY) private readonly delivery: AccountLinkDelivery | null,
  ) {}

  async hasCapability(userId: string, capabilityKey: string): Promise<boolean> {
    return (await this.roleWithCapability(userId, capabilityKey)) !== null;
  }

  async readPropertySchemaGrant(
    input: Parameters<UserRepositoryPort["readPropertySchemaGrant"]>[0],
  ) {
    const result = await this.users.readPropertySchemaGrant(input, (actor, targetRole) =>
      this.canManagePropertySchemaGrant(actor, targetRole),
    );
    if (result.status !== "found") return result;
    const { createdAt, updatedAt, grantCreatedAt, grantUpdatedAt, ...record } = result.record;
    return {
      status: "found" as const,
      record: {
        ...record,
        capabilityKey: PROPERTY_SCHEMA_MANAGE_CAPABILITY,
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
        grantCreatedAt: grantCreatedAt?.toISOString() ?? null,
        grantUpdatedAt: grantUpdatedAt?.toISOString() ?? null,
        effective:
          record.status === "ACTIVE" &&
          this.permitsCapability({
            hasRoleCapability: record.roleDefault,
            userGrant: record.override === "DEFAULT" ? undefined : record.override,
          }),
      },
    };
  }

  changePropertySchemaGrant(input: Parameters<UserRepositoryPort["changePropertySchemaGrant"]>[0]) {
    if (input.actorId === input.userId) return Promise.resolve("forbidden" as const);
    const parsed = propertySchemaGrantRequestSchema.safeParse({
      mode: input.mode,
      expectedOverride: input.expectedOverride,
    });
    if (!parsed.success) return Promise.resolve("invalid-input" as const);
    return this.users.changePropertySchemaGrant(input, (actor, targetRole) =>
      this.canManagePropertySchemaGrant(actor, targetRole),
    );
  }

  private canManagePropertySchemaGrant(actor: CapabilityContext | null, targetRole?: string) {
    return (
      actor !== null &&
      this.permitsCapability(actor) &&
      (actor.actorRole === "admin" || actor.actorRole === "superadmin") &&
      (targetRole === undefined || targetRole === "manager")
    );
  }

  async roleWithCapability(userId: string, capabilityKey: string): Promise<string | null> {
    const context = await this.users.findCapabilityContext(userId, capabilityKey);
    return this.roleFromCapabilityContext(context);
  }

  roleFromCapabilityContext(context: CapabilityContext | null): string | null {
    return context && this.permitsCapability(context) ? context.actorRole : null;
  }

  async listUsers(actorId: string, query: UserListQuery) {
    const actor = await this.users.findCapabilityContext(actorId, USER_LIST_CAPABILITY);
    if (!actor || !this.permitsCapability(actor)) return null;
    if (actor.actorRole !== "admin" && actor.actorRole !== "superadmin") return null;

    const roleScope = actor.actorRole === "admin" ? STAFF_ACCOUNT_ROLES : undefined;
    const [
      { records, totalItems },
      statusActor,
      invitationActor,
      cancellationActor,
      createActor,
      roleActor,
      grantActor,
    ] = await Promise.all([
      this.users.listUsers(query, roleScope),
      this.users.findCapabilityContext(actorId, ACCOUNT_STATUS_CAPABILITY),
      this.delivery ? this.users.findCapabilityContext(actorId, INVITATION_ISSUE_CAPABILITY) : null,
      this.users.findCapabilityContext(actorId, INVITATION_CANCEL_CAPABILITY),
      this.users.findCapabilityContext(actorId, ACCOUNT_CREATE_CAPABILITY),
      this.users.findCapabilityContext(actorId, ACCOUNT_ROLE_CAPABILITY),
      this.users.findCapabilityContext(actorId, USER_GRANT_MANAGE_CAPABILITY),
    ]);
    const totalPages = Math.min(Math.ceil(totalItems / query.pageSize), USER_LIST_MAX_PAGE);
    const canManageStatuses =
      statusActor?.actorRole === actor.actorRole && this.permitsCapability(statusActor);
    const disabledUserIds = canManageStatuses
      ? records.filter(({ status }) => status === "DISABLED").map(({ id }) => id)
      : [];
    const invitationActions = new Map(
      records
        .filter(({ status }) => status === "INVITED")
        .map(
          ({ id, role }) =>
            [
              id,
              {
                issue: this.canManageInvitation(invitationActor, role),
                cancel: this.canManageInvitation(cancellationActor, role),
              },
            ] as const,
        )
        .filter(([, actions]) => actions.issue || actions.cancel),
    );
    const changeableRoles = this.allowedAccountRoles(
      roleActor?.actorRole === actor.actorRole ? roleActor : null,
    );
    const [usersWithPassword, openInvitationsByUser, creatableRoles, configuredChangeableRoles] =
      await Promise.all([
        this.users.findUsersWithPassword(disabledUserIds),
        this.users.findOpenInvitationsByUser([...invitationActions.keys()], new Date()),
        this.users.findConfiguredAccountRoles(this.allowedAccountRoles(createActor)),
        this.users.findConfiguredAccountRoles(changeableRoles),
      ]);
    return {
      items: records.map((account) => ({
        ...account,
        canManagePropertySchemaGrant:
          grantActor?.actorRole === actor.actorRole &&
          this.canManagePropertySchemaGrant(grantActor, account.role)
            ? (true as const)
            : undefined,
        canIssueInvitation:
          invitationActions.get(account.id)?.issue && !openInvitationsByUser.has(account.id)
            ? (true as const)
            : undefined,
        cancellableInvitationId: invitationActions.get(account.id)?.cancel
          ? openInvitationsByUser.get(account.id)
          : undefined,
        availableRoles:
          account.id !== actorId && changeableRoles.some((role) => role === account.role)
            ? configuredChangeableRoles.filter((role) => role !== account.role)
            : undefined,
        availableStatus:
          canManageStatuses &&
          account.id !== actorId &&
          canManageTarget(actor.actorRole, account.role)
            ? nextAccountStatus({
                status: account.status,
                hasPassword: account.status === "ACTIVE" || usersWithPassword.has(account.id),
              })
            : undefined,
      })),
      page: query.page,
      pageSize: query.pageSize,
      totalItems,
      totalPages,
      creatableRoles,
      hasNextPage: query.page < totalPages,
    };
  }

  createBackOfficeAccount(input: CreateBackOfficeAccount) {
    return this.users.createBackOfficeAccount(
      { ...input, email: normalizeInternalEmail(input.email) },
      (actor, role) => this.allowedAccountRoles(actor).includes(role),
    );
  }

  changeAccountRole(input: AccountRoleChange) {
    if (input.actorId === input.userId) return Promise.resolve("forbidden" as const);

    return this.users.changeAccountRole(input, (actor, role) =>
      this.allowedAccountRoles(actor).some((allowedRole) => allowedRole === role),
    );
  }

  private allowedAccountRoles(actor: CapabilityContext | null): readonly ManagedAccountRole[] {
    if (!actor || !this.permitsCapability(actor)) return [];
    if (actor.actorRole === "superadmin") return MANAGED_ACCOUNT_ROLES;
    if (actor.actorRole === "admin") return STAFF_ACCOUNT_ROLES;
    return [];
  }

  changeAccountStatus(input: AccountStatusChange) {
    if (input.actorId === input.userId) return Promise.resolve("forbidden" as const);

    return this.users.changeAccountStatus(input, (account) => {
      const { actorRole, target } = account;
      if (
        !this.permitsCapability(account) ||
        (actorRole !== "admin" && actorRole !== "superadmin")
      ) {
        return "forbidden";
      }
      if (!target) return "not-found";
      if (!canManageTarget(actorRole, target.role)) return "forbidden";
      if (!nextAccountStatus(target)) return "invalid-status";
      return target.status === input.status ? "unchanged" : "apply";
    });
  }

  private permitsCapability({
    userGrant,
    hasRoleCapability,
  }: Pick<CapabilityContext, "userGrant" | "hasRoleCapability">): boolean {
    return userGrant === undefined ? hasRoleCapability : userGrant === "ALLOW";
  }

  private canManageInvitation(actor: CapabilityContext | null, targetRole?: string): boolean {
    return (
      actor !== null &&
      this.permitsCapability(actor) &&
      (actor.actorRole === "admin" || actor.actorRole === "superadmin") &&
      (targetRole === undefined || canManageTarget(actor.actorRole, targetRole))
    );
  }

  async issueInvitation(input: InvitationAction) {
    if (!this.delivery) return "delivery-unavailable";

    const { token, digest } = this.accountLinks.issue();
    const result = await this.users.issueInvitation(
      { ...input, tokenDigest: digest, validForMs: INVITATION_LIFETIME_MS },
      (actor, targetRole) => this.canManageInvitation(actor, targetRole),
    );
    if (result.status === "issued") {
      this.delivery.capture({
        purpose: "INVITATION",
        email: result.email,
        token,
        expiresAt: result.expiresAt,
      });
    }
    return result.status;
  }

  cancelInvitation(input: InvitationCancellation) {
    return this.users.cancelInvitation(input, (actor, targetRole) =>
      this.canManageInvitation(actor, targetRole),
    );
  }

  async requestPasswordReset({ email, correlationId }: { email: string; correlationId: string }) {
    if (!this.delivery) return "delivery-unavailable";

    const normalizedEmail = normalizeInternalEmail(email);
    if (!normalizedEmail || normalizedEmail.length > INTERNAL_EMAIL_MAX_LENGTH) return "accepted";

    const { token, digest } = this.accountLinks.issue();
    const issued = await this.users.issuePasswordReset({
      email: normalizedEmail,
      correlationId,
      tokenDigest: digest,
      validForMs: PASSWORD_RESET_LIFETIME_MS,
    });
    if (issued) {
      this.delivery.capture({
        purpose: "PASSWORD_RESET",
        email: issued.email,
        token,
        expiresAt: issued.expiresAt,
      });
    }
    return "accepted";
  }

  async acceptInvitation(input: PasswordLinkInput) {
    const result = await this.redeemPasswordLink("INVITATION", input);
    if (result === "invalid-link") return "invalid-invitation";
    return result === "completed" ? "accepted" : result;
  }

  async resetPassword(input: PasswordLinkInput) {
    const result = await this.redeemPasswordLink("PASSWORD_RESET", input);
    return result === "completed" ? "reset" : result;
  }

  private async redeemPasswordLink(
    purpose: AccountLinkPurpose,
    { token, password, correlationId }: PasswordLinkInput,
  ): Promise<"completed" | "invalid-link" | "invalid-password"> {
    if (
      Buffer.byteLength(password) > PASSWORD_MAX_BYTES ||
      Array.from(password).length < NEW_PASSWORD_MIN_CHARACTERS
    ) {
      return "invalid-password";
    }
    const tokenDigest = this.accountLinks.digest(token);
    if (!tokenDigest) return "invalid-link";

    const user = await this.users.findUserForPasswordLink(tokenDigest, purpose, new Date());
    if (!user) return "invalid-link";

    const passwordHash = await this.passwords.hash(password);
    const completed = await this.users.redeemPasswordLink({
      purpose,
      userId: user.userId,
      tokenDigest,
      passwordHash,
      correlationId,
    });
    return completed ? "completed" : "invalid-link";
  }
}
