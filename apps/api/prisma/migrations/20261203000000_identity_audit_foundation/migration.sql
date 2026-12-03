BEGIN;

CREATE TYPE "internal_user_status" AS ENUM ('INVITED', 'ACTIVE', 'DISABLED');
CREATE TYPE "user_grant_effect" AS ENUM ('ALLOW', 'DENY');
CREATE TYPE "identity_token_purpose" AS ENUM ('INVITATION', 'PASSWORD_RESET');
CREATE TYPE "audit_result" AS ENUM ('SUCCEEDED', 'DENIED', 'FAILED');

CREATE TABLE "roles" (
    "id" UUID PRIMARY KEY,
    "key" VARCHAR(64) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "uq_roles_key" UNIQUE ("key")
);

CREATE TABLE "capabilities" (
    "key" VARCHAR(96) PRIMARY KEY,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE "internal_users" (
    "id" UUID PRIMARY KEY,
    "email" VARCHAR(254) NOT NULL,
    "display_name" VARCHAR(160) NOT NULL,
    "role_id" UUID NOT NULL,
    "status" "internal_user_status" NOT NULL DEFAULT 'INVITED',
    "password_hash" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "internal_users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "uq_internal_users_email" UNIQUE ("email"),
    -- Canonical email is also normalized by the application before querying.
    CONSTRAINT "chk_internal_users_email_canonical" CHECK (length("email") > 0 AND "email" = lower(btrim("email"))),
    CONSTRAINT "chk_internal_users_password_status" CHECK (
        ("status" <> 'ACTIVE' OR ("password_hash" IS NOT NULL AND length("password_hash") > 0))
        AND ("status" <> 'INVITED' OR "password_hash" IS NULL)
    )
);
CREATE INDEX "idx_internal_users_role_id" ON "internal_users" ("role_id");

CREATE TABLE "role_capabilities" (
    "role_id" UUID NOT NULL,
    "capability_key" VARCHAR(96) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pk_role_capabilities" PRIMARY KEY ("role_id", "capability_key"),
    CONSTRAINT "role_capabilities_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "role_capabilities_capability_key_fkey" FOREIGN KEY ("capability_key") REFERENCES "capabilities" ("key") ON DELETE RESTRICT ON UPDATE RESTRICT
);

CREATE TABLE "user_grants" (
    "user_id" UUID NOT NULL,
    "capability_key" VARCHAR(96) NOT NULL,
    "effect" "user_grant_effect" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "pk_user_grants" PRIMARY KEY ("user_id", "capability_key"),
    CONSTRAINT "user_grants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "internal_users" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "user_grants_capability_key_fkey" FOREIGN KEY ("capability_key") REFERENCES "capabilities" ("key") ON DELETE RESTRICT ON UPDATE RESTRICT
);

CREATE TABLE "sessions" (
    "id" UUID PRIMARY KEY,
    "user_id" UUID NOT NULL,
    "token_digest" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "mfa_verified_at" TIMESTAMPTZ(3),
    CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "internal_users" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "uq_sessions_token_digest" UNIQUE ("token_digest"),
    CONSTRAINT "chk_sessions_digest_length" CHECK (octet_length("token_digest") = 32),
    CONSTRAINT "chk_sessions_expiry" CHECK ("expires_at" > "created_at")
);
CREATE INDEX "idx_sessions_user_revocation" ON "sessions" ("user_id", "revoked_at");
CREATE INDEX "idx_sessions_expiration" ON "sessions" ("expires_at");

CREATE TABLE "identity_tokens" (
    "id" UUID PRIMARY KEY,
    "user_id" UUID NOT NULL,
    "purpose" "identity_token_purpose" NOT NULL,
    "token_digest" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "consumed_at" TIMESTAMPTZ(3),
    "revoked_at" TIMESTAMPTZ(3),
    CONSTRAINT "identity_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "internal_users" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "uq_identity_tokens_digest" UNIQUE ("token_digest"),
    CONSTRAINT "chk_identity_tokens_digest_length" CHECK (octet_length("token_digest") = 32),
    CONSTRAINT "chk_identity_tokens_expiry" CHECK ("expires_at" > "created_at")
);
CREATE INDEX "idx_identity_tokens_user_purpose" ON "identity_tokens" ("user_id", "purpose", "consumed_at", "revoked_at");
CREATE INDEX "idx_identity_tokens_expiration" ON "identity_tokens" ("expires_at");

CREATE TABLE "audit_events" (
    "id" UUID PRIMARY KEY,
    "actor_id" UUID,
    "actor_role_key" VARCHAR(64),
    "capability_key" VARCHAR(96),
    "action" VARCHAR(96) NOT NULL,
    "target_type" VARCHAR(64) NOT NULL,
    "target_id" UUID,
    "result" "audit_result" NOT NULL,
    "safe_changes" JSONB,
    "correlation_id" UUID NOT NULL,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_events_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "internal_users" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "chk_audit_events_changes_object" CHECK ("safe_changes" IS NULL OR jsonb_typeof("safe_changes") = 'object')
);
CREATE INDEX "idx_audit_events_timeline" ON "audit_events" ("occurred_at", "id");
CREATE INDEX "idx_audit_events_actor_timeline" ON "audit_events" ("actor_id", "occurred_at", "id");
CREATE INDEX "idx_audit_events_target" ON "audit_events" ("target_type", "target_id", "occurred_at");

COMMIT;
