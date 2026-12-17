# API and Contract Rules

## Contract Ownership

- NestJS OpenAPI is the canonical HTTP contract.
- Generate `packages/api-client`; never duplicate request/response interfaces by hand in Next.js.
- API DTOs are explicit contract models, not Prisma entities or Domain objects.
- Contract changes are reviewed and checked in CI for breaking changes.

## Endpoint Families

```text
/api/v1/public/*     public read and Inquiry operations
/api/v1/admin/*      authenticated Back Office operations
/api/v1/system/*     worker/revalidation/internal callbacks; never browser-public
```

Representative resources:

```text
GET  /public/listings
GET  /public/listings/{localizedSlugOrCode}
GET  /public/search/suggestions
GET  /public/places
GET  /public/collections/{localizedSlugOrKey}
GET  /public/content/{type}/{slug}
POST /public/inquiries

POST /admin/auth/*
GET  /admin/users
PATCH /admin/users/{userId}/status
GET  /admin/properties
POST /admin/properties
GET  /admin/properties/{propertyId}
PUT  /admin/properties/{propertyId}
POST /admin/listings/{id}/publish
POST /admin/listings/{id}/unpublish
POST /admin/listings/{id}/archive
POST /admin/imports/properties
POST /admin/imports/{id}/confirm
GET  /admin/geographic-areas
GET  /admin/points-of-interest
POST /admin/points-of-interest
POST /admin/properties/{id}/nearby/recalculate
GET  /admin/discovery-collections
POST /admin/discovery-collections
GET  /admin/audit-events
```

Exact resource naming is finalized with the OpenAPI design; action endpoints are acceptable only for real state transitions, not generic CRUD aliases.

`GET /api/v1/admin/property-types` lists active Property Types with bounded `page` and `pageSize`. `POST` to the same resource accepts a canonical key, group and Thai/English names. Both require `property.schema.manage` and an eligible Admin, Superadmin or Manager role. Nest owns creator attribution. Creation and its Audit Event commit together. Reserved keys return `409`, including archived keys.

`GET /api/v1/admin/audit-events` lists Internal User Audit Events within the scope in [Roles and Permissions](../product/roles-permissions.md#audit-event-visibility). It accepts `page` and `pageSize`, sorts by occurrence time and ID descending, and reports totals after authorization. It returns identifiers, the current actor and target display names, action, result and timestamps. Missing names are null. Email addresses are excluded from the response. The API records successful reads separately from the returned account timeline.

The Back Office user list includes `availableStatus` on rows where the authenticated actor can deactivate or reactivate the account. Use that value as the requested status. The mutation rechecks the current session, permission and account state when submitted.

The list includes `availableRoles` on rows the actor can change. `PATCH /api/v1/admin/users/{userId}/role` accepts `{ role }` and returns `204` when the account has that role, including repeated requests with the same role. Nest rechecks the session, capability and both roles at the write boundary. The [role-change effects](../product/roles-permissions.md#internal-user-lifecycle) and Audit Event are committed together.

The list includes `canIssueInvitation: true` when the actor may issue an invitation for that row and the account has no usable invitation. The issue endpoint rechecks eligibility when submitted.

`POST /api/v1/admin/users` accepts `displayName`, `email` and `role` and returns HTTP 201 with the new account ID. The account starts in `INVITED` status and invitation delivery is a separate operation. Use `creatableRoles` from the list endpoint for the form's role choices. The create endpoint rechecks permission and role scope.

Accept a Back Office invitation at `POST /api/v1/admin/users/invitations/accept` using JSON with `token` and `password`. The single-use token authorizes the transition before the user has a session. A successful response is HTTP 204, after which the user signs in. Invitation acceptance and sign-in have separate request limits.

Request a Back Office password reset at `POST /api/v1/admin/users/password-reset/request` with `email`. For a valid email format, the normal response is an empty HTTP 202 regardless of account eligibility. Complete a reset at `POST /api/v1/admin/users/password-reset/complete` with `token` and `password`. An empty HTTP 204 means the password changed and the old sessions were revoked. The two operations have separate request limits.

Issue an invitation at `POST /api/v1/admin/users/{userId}/invitations` with an authenticated Back Office session. A successful request returns HTTP 204 and delivers the link through the configured adapter. The response contains no token or link. Ineligible accounts and existing usable invitations return 409.

Cancel the invitation identified by `cancellableInvitationId` at `DELETE /api/v1/admin/users/{userId}/invitations/{invitationId}`. An empty HTTP 204 means the specified invitation is unusable. Repeating cancellation for an old ID leaves later invitations alone. The list only provides this ID to actors allowed to cancel that invitation.

## Hybrid BFF

- Browser Client Components call same-origin Next BFF routes.
- Next Server Components call NestJS directly with the generated server client.
- BFF maps cookies/CSRF and web-specific shapes but does not reproduce business rules.
- NestJS endpoints remain authoritative for authorization and validation.

## Request Rules

- Validate content type, body size, path/query/body values and unknown properties.
- Use allowlists for sort/filter fields.
- Location query uses stable `areaId`, `projectId` or `poiId` plus validated `maxDistanceMeters`; localized names are display text, not identifiers.
- Public search may sort by distance only when a POI/location context is present.
- Approximate and routed distance fields are distinct contract values with calculation method/timestamp.
- Public filter state has deterministic serialization and stable ordering.
- State-changing/retryable operations accept idempotency where duplicates have business impact, especially Inquiry and import confirmation.
- Never use GET for state changes.
- CSV import is asynchronous after confirmed preview.

## Response Rules

- Stable resource DTOs with explicit nullable/optional semantics.
- Money: `{ amount, currency }` as decimal-safe string at the JSON boundary.
- Area: canonical sqm plus server-produced display values when useful.
- Dates: ISO 8601 with timezone.
- Localized content returns resolved locale plus available locales.
- Public Listing DTOs are purpose-built projections and cannot contain private fields.

## Pagination

- Public SEO listing pages accept deterministic `page` pagination aligned with URL state.
- Back Office large tables may use cursor pagination for stable traversal.
- Responses include page/cursor metadata and total count only when the cost is bounded.
- Every collection endpoint has a server-owned default and hard maximum page size; missing pagination must never mean “return every row.”
- Reject invalid/negative/out-of-range values through the transport schema, and use a deterministic tie-breaker in every paginated sort.

## Errors

Use one owned problem-details shape with:

- stable machine-readable code
- safe localized/user message where appropriate
- HTTP status
- field violations
- correlation ID

Do not expose stack traces, SQL, provider errors, secrets or private data. Adapters translate external errors before they reach controllers.

## Security

`PATCH /api/v1/admin/property-types/{typeId}` updates at least one of `nameTh`, `nameEn` or `group`. The key and creator stay fixed. It requires the same authorization as Property Type creation and rejects archived records. Changed values and their Audit Event commit together. Repeating the current values returns 204 without a new audit record or timestamp write.

- Rate-limit public Inquiry/search-suggestion and authentication endpoints separately.
- Verify session and capability for every admin operation.
- CSRF/origin protection at BFF; final authorization in NestJS.
- Audit privileged reads/writes required by the permission matrix.
- Internal system endpoints use authenticated service identity and replay protection.

The Attribute Definition list includes `propertyTypes` with current Thai/English names and archive flags for each assigned type, including types archived after assignment. The existing `propertyTypeIds` is derived from the same relation and retained for write compatibility; no persistence metadata is exposed in these nested summaries.

Next forwards Attribute Definition edits through its private same-origin `PUT /api/attribute-definitions/{definitionId}` BFF using the generated client. It checks origin/session and bounded JSON payloads, returns an empty no-store success response, and preserves Nest status codes for authorization, validation and stale-version feedback. Nest remains authoritative for identity/type immutability and revision behavior.

`POST /api/v1/admin/attribute-definitions/{definitionId}/deprecate` accepts `{ expectedVersion }` and returns empty `204` on transition or authorized retry. It atomically sets deprecatedAt/updatedAt and records one Audit Event without deleting historical rows or releasing the key. Active stale versions return `409`; missing definitions return `404`. Authorization is rechecked even for already deprecated records. It does not restore definitions. Next confirmation captures name/version together and sends its private same-origin BFF `POST /api/attribute-definitions/{definitionId}/deprecate` through the generated client with a 4096-byte JSON limit. Success navigation retains pagination and its notice through past-end redirects; stale confirmation requests do not silently switch to a newer version.

## Cache Semantics

`PUT /api/v1/admin/attribute-definitions/{definitionId}` replaces the complete editable snapshot using `{ expectedVersion, snapshot }`. Key and data type are immutable under `ATTR-Q02: A`; Nest resolves them from the locked definition. Omitted optional metadata is cleared and defaultable fields take schema defaults. Changes append a version with options/applicability and an Audit Event atomically; identical content at the current version returns the existing version without another audit. Stale or deprecated definitions return `409`; missing definitions return `404`. New applicability must reference active Property Types; existing archived assignments may be retained. Historical snapshots remain unchanged. OpenAPI owns the exact payload and generated client.

- Public GET responses declare cache policy intentionally.
- Admin/private responses use `no-store`.
- Publication events drive Typesense projection and targeted Next revalidation.
- API never reports search/index synchronization as the source-of-truth commit.

## Manager Property Schema grant

`GET /api/v1/admin/users/{userId}/property-schema-grant` returns the Manager's role default, override, effective permission and account/grant timestamps. Inactive accounts remain ineffective. `PUT` accepts only `mode: DENY | DEFAULT` and `expectedOverride: DEFAULT | ALLOW | DENY`, returning empty `204` for a change or an already satisfied mode. Conflicting changes return `409`. Nest rechecks the live session and actor/target scope under ordered account locks and commits the grant change with its Audit Event. Sessions and identity links remain valid. The user list exposes optional `canManagePropertySchemaGrant` for eligible Manager rows; this is UI eligibility, not authorization. Exact schemas and generated operations remain owned by OpenAPI. See [Roles and Permissions](../product/roles-permissions.md) for policy.

Next exposes private `GET`/`PUT /api/users/{userId}/property-schema-grant` through the generated client. The GET projection includes only display name, email, account status, role default, override and effective permission. PUT uses the shared account mutation boundary with same-origin/session checks, a 256-byte JSON limit and empty no-store responses preserving approved Nest statuses. The dialog loads current data when opened; stale conflicts reload the record and clear the selection before another confirmation. Next does not decide eligibility or effective permission.

## Property Catalog intake and list

`POST /api/v1/admin/properties` creates an independently brokered draft from internal name, active Property Type and optional exact decimal area/legacy reference. The server supplies immutable `PR-` + eight non-confusing random characters, creator and timestamps. Code collisions retry at most five times; exhaustion returns `503` without inserting another record. Creation and `property.created` Audit Event commit together. Unknown identity/workflow/publication fields are rejected. Missing types return `404`; archived types return `409`.

`GET /api/v1/admin/properties` returns non-archived records with current type names/archive flags and `createdByName`, the current creator display name rather than contact information. It preserves immutable creator identity separately. Results sort by createdAt/id descending and share a snapshot with the authorized count. `GET /api/v1/admin/properties/property-type-choices` exposes only active type identity and Thai/English names for Catalog intake, without granting Schema access. These private no-store endpoints require active Admin/Superadmin/Manager with `property.catalog.manage`; page/pageSize are bounded. OpenAPI owns exact schemas and generated operations. They create no Listing or public publication.

Next renders the private Thai Catalog list/create screens using the generated server client. Browser creation uses `POST /api/properties` with same-origin/session checks and a 4096-byte JSON limit; success is empty `201` with `no-store`. The type picker uses private `GET /api/properties/type-choices`, projecting only IDs, bilingual names and page totals from the Catalog-scoped endpoint. Nest remains authoritative for type eligibility and creation. The form preserves exact decimal strings and does not accept a user-supplied Property Code or creator. It prevents concurrent submissions but does not automatically retry POST: an uncertain result asks the operator to check the register before retrying. Success navigation and past-end page correction preserve the creation notice; archived type names remain readable in existing rows.

## Property context intake and choices

Property create additionally accepts optional nullable `directProjectId` or `buildingId`, mutually exclusive even when they would resolve to the same Project. Omit both for standalone intake. A Building supplies the effective Project; a standalone Building supplies no Project. Existing requests remain valid. Nest validates the active Type, Building and effective Project under locks, then commits normalized references with `property.created` atomically. Missing references return 404 and archived references return 409. No endpoint to replace an existing Property context is included yet.

Property create/list responses include minimal `project` and `building` summaries (identity, code, bilingual names and archive flag), or null. `project` is derived from Building when present; existing archived references stay readable with current labels. Contacts, locations and parent persistence metadata are excluded.

`GET /api/v1/admin/properties/project-choices` returns active direct Project choices. `/building-choices` returns active Buildings whose Project, if any, is also active, with a minimal effective Project summary. Both use the Catalog authorization, bounded pagination, consistent snapshot and no-store policy above. A choice does not reserve eligibility; creation checks again under locks. The generated OpenAPI client owns the transport types.

Next adds private `GET /api/properties/project-choices` and `/building-choices` through the generated operations and shared Catalog GET boundary. Both return only display id/label pages. Building labels include their effective Project or the standalone-Building indication. Server-rendered initial choices use the same explicit projections; failure of optional context choices retains the standalone form and offers reload when that mode is selected.

The RHF/Zod form selects standalone, direct Project or Building mode. Changing mode clears the inactive references; the request mapper sends only the active reference and no UI mode field. Required selections, readable cached labels, pending/loading/error focus, manual stale-reference reload and uncertain-save input retention are owned by the feature; Nest remains authoritative. Property lists display Project/Building names, business codes and archive state, with no visible UUID. The table includes an edit action, has a matching eleven-column loading skeleton and scrolls inside its own container.

## Draft Property detail and editing

`GET /api/v1/admin/properties/{propertyId}` returns one non-archived Property under live Catalog authorization with a consistent private snapshot. Detail adds `version`, `directProjectId` and `buildingId` to the existing safe record projection. Missing/archived Property returns 404. Existing create/list response shapes remain unchanged.

`PUT` to the same path accepts `{ expectedVersion, snapshot }`. The complete editable snapshot requires internal name, Property Type and explicit nullable area, legacy reference, direct Project and Building; the two context references remain exclusive. Identity/code/creator/createdAt are immutable. Nest locks the actor/session, Property, Type, optional Building and effective Project in that order. A real change increments version and updatedAt with `property.updated` atomically. Identical values at the current version return unchanged detail with no row/Audit write; stale versions return409 even for identical content. Retained archived references are allowed; new selections require active parents, including Project through Building. Missing references return404, archived Property/new references return409; Int32 version exhaustion returns503 for a real change. Update Audit contains versions, changed-field names and safe reference summaries, excluding private internal-name/legacy-text values. OpenAPI owns exact schemas; Next consumes the generated client.

Next exposes private `GET`/`PUT /api/properties/{propertyId}` through generated Nest operations. GET validates the route/query/session and returns an explicit safe editor projection, excluding raw record/creator IDs; the route parameter already identifies the record. PUT uses the shared Catalog mutation boundary for same-origin/session checks, bounded JSON and empty no-store responses. Neither endpoint retries writes automatically or replaces Nest validation/authorization.

The Thai editor at `/th/back-office/properties/{propertyId}/edit` shares its RHF/Zod fields and nine-field snapshot mapper with create. Code, creator name and timestamps are read-only. Preset display labels retain archived or out-of-page references; choice-loading errors remain distinct from empty choices. A failed save preserves input. A 404/409 blocks saving until the user loads current data: a newer version requires explicit adoption before replacing the draft; the same version lets the user retain input and refresh stale choices. Loading, retry, not-found and update-success feedback are feature-owned.

### Room/floor facts extension

Property POST/list/detail/PUT include bedrooms, bathrooms and floorLabel. POST accepts these facts optionally; omitted values become null. Read responses always include explicit nullable facts. Counts are nonnegative Int32 integers without string/Boolean coercion; zero is distinct from unknown. The floor is trimmed nonblank display text up to 32 characters, not a numeric range or total building storeys.

PUT retains the required original six-field snapshot. The added room/floor fields may be omitted by older clients to preserve current values, or set explicitly to null to clear them. The application resolves omission against the locked current record, compares the normalized full snapshot and passes that snapshot to persistence. Identical normalized facts do not alter version/timestamps/Audit; stale versions still conflict. Catalog authorization, archived-reference rules and atomic Audit apply unchanged. Audit records changed-field names without floor-label/private-text values. The accepted Next UI includes all three facts in its bounded private editor/recovery view and shared create/edit fields. RHF keeps count inputs as strings, validates integer/range bounds, then maps blank to null and zero to numeric zero; floor text trims before sending the explicit nine-field snapshot. Failed saves retain all inputs and adopting the latest snapshot resets all three facts only after explicit user action. The Catalog table and recovery view share a summary that distinguishes zero from unknown, with a matching eleven-column table skeleton. HTTP smoke also proves older six-field BFF requests preserve populated facts.

### Draft Property archive

`POST /api/v1/admin/properties/{propertyId}/archive` accepts only `{ expectedVersion }` and returns empty private/no-store `204` for a transition or an authorized already-archived retry. Active stale versions return409; missing Property returns404 and active Int32 version exhaustion returns503. Nest rechecks Catalog actor/session/role/capability under account/session locks before reading the Property or treating an archive as already satisfied. The Property row lock serializes update/archive; a real archive sets archivedAt/updatedAt, increments version and appends one `property.archived` Audit atomically. Already-archived retries, including the original version, change no fields/timestamps/version/Audit. Invalid payloads are still rejected.

Archive preserves every fact/reference/code/creator/creation timestamp, reserves the code and does not cascade to Project/Building. Existing normal lists and detail/editor reads exclude archived Properties. There is no hard-delete/restore command or public publication workflow in this package. Audit includes business code, before/after version and archive timestamp without internal-name, legacy or floor-label text values. The Product Owner accepted Next archive confirmation on 2026-12-15. The list action reads the private detail projection afresh and captures name/code/version together before enabling confirmation. Its thin same-origin POST BFF uses the generated archive operation, bounded JSON and the shared Catalog mutation boundary. A stale response requires explicit reload and review; an uncertain response permits manual retry with the same captured version. Canceling a read discards late results, pending mutations prevent duplicate submission/closing, and success preserves pagination with a focused notice. The feature-owned editor loader is shared with edit recovery; it does not move authorization out of Nest.

## Project context create and list

`POST /api/v1/admin/projects` requires both trimmed Thai and English names and returns `201` with server-owned immutable PJ code, creator identity/current display name and timestamps. It rejects unknown identity/workflow fields and commits `project.created` atomically; duplicate codes retry at most five times, exhaustion returns `503`. `GET` on the same path returns only non-archived Projects, ordered by createdAt/id descending with a consistent count and bounded Catalog pagination. Both endpoints use the existing Catalog role/capability policy and recheck the active session under account/session locks. Responses are private/no-store with no creator contact details. No Building, Property assignment or publication is created. Exact schemas are owned by OpenAPI and its generated client.

Next Project list/create renders a Thai Back Office UI at `/th/back-office/projects`. Server reads use the generated Nest client; browser creation goes through private `POST /api/projects`. Project and Property creates share an owned Catalog BFF boundary for origin/session checks, a 4096-byte JSON limit, empty no-store responses and approved status forwarding. Payload validation and authorization stay in Nest. The form requires both localized names, prevents concurrent submissions and preserves input on an uncertain save without automatic POST retry. Lists display creator names, code and timestamps; success feedback survives past-end pagination.

## Project detail and versioned name editing

Private GET `/api/v1/admin/projects/{projectId}` returns the existing Project record plus version and nullable archivedAt under live Catalog authorization. Archived Projects remain readable for reference. Private PUT accepts strict `{expectedVersion,snapshot:{nameTh,nameEn}}`; names follow the existing required/trimmed bilingual constraints. Identity/code/creator/createdAt and archive state cannot be supplied for editing. Missing Project returns404; stale or archived edits return409. Active current-version no-ops preserve version/timestamps/Audit; a real change at Int32 exhaustion returns503.

Under PROJECT-EDIT-Q01/Q02:A, referenced Projects can be renamed without mutating Building/Property identities, relationships, lifecycle, versions or timestamps. Dependent read projections resolve current central names. Actor/session authorization precedes the Project lock; ReadCommitted names/version/update timestamp and one safe project.updated Audit commit atomically. Audit includes code, from/to version and changed-field names, without label payloads. Create/list response shapes remain unchanged. Product Owner accepted on 2026-12-17 after309tests, generated `readProject`/`updateProject` compatibility and native verification. After uncertain writes, read current detail before retry. No archive/restore command or new migration is included; Next UI is a separate package.

## Building context create, list and Project choices

`POST /api/v1/admin/buildings` requires Thai/English names and accepts optional nullable Project ID. Nest assigns immutable BL code, creator and timestamps and atomically records `building.created`; duplicate codes retry at most five times before `503`. Under Catalog authorization, the referenced Project is share-locked and checked active: missing returns `404`, archived returns `409`. `GET` lists non-archived Buildings ordered by createdAt/id descending with a consistent count; Project summaries retain current names/code/archive flag even after parent archive. `GET /api/v1/admin/buildings/project-choices` returns only active Project identity/code/bilingual names and bounded pagination. All three endpoints recheck live Catalog session/role/capability and are private/no-store, with no contacts or location data. They do not create Property, Unit or Listing; OpenAPI owns exact schemas and generated operations.

Next Building list/create lives at `/th/back-office/buildings` with a Thai UI and required bilingual names. Browser creates use private `POST /api/buildings` through the shared Catalog mutation boundary. `GET /api/buildings/project-choices` uses the shared cookie/query/status boundary and returns only display-oriented id/label pages (Thai Project name plus PJ code); the Property type-choice projection stays unchanged. Owner-specific wrappers compose the controlled Catalog reference picker, preserving selection labels across pages and distinguishing required Property Type from optional standalone Project. Stale Project responses require explicit reload/reselection while retaining names; uncertain saves preserve input without automatic POST retry. Existing archived Project names remain visible in the Building list.

## Attribute Value validation boundary

The Property Schema value-validation contract is implemented and accepted independently of HTTP endpoints. Definition intake/revision and saved-value validation share module-owned rule schemas. The validator accepts explicit dataType, validation and optionKeys for the caller-selected version; its result is a plain valid/value, invalid-value or invalid-definition outcome. It does not expose Zod errors or rejected input through its failure result. Exact numeric strings, strict booleans, stable option keys and date-only values are validated without implicit conversion. Catalog owns permission, lifecycle, version selection/adoption, explicit clearing and atomic persistence/Audit. No Attribute Value HTTP operation or generated-client change is introduced by this validation package; OpenAPI freshness and existing HTTP regression tests pass.

## Property Attribute read

`GET /api/v1/admin/properties/{propertyId}/attributes` returns a private/no-store paginated field view under live Catalog authorization. Missing or archived Properties return404; authorization runs before resource lookup. Property version, count, page and metadata share the existing authorized RepeatableRead snapshot. Pagination uses the Catalog page/pageSize bounds; ordering is selected-version sortOrder, definition key and identity. Empty and past-end pages retain the count/envelope.

Each row describes either a latest applicable non-deprecated empty field or a current saved value. `definitionVersion` retains the saved version's labels/options/rules whenever a value exists; `currentValue` is null when unfilled and preserves explicit false, strings and arrays otherwise. Deprecated definitions with saved values remain readable. `newerVersion` is metadata only, included when a different latest version is active and applicable; it never adopts that version. Retired values are excluded, including after a type change back. Creator display names and value timestamps are projected without creator IDs, emails, private Property names or contacts. Metadata/current-value validation uses the Property Schema public validators and fails closed with503 for invalid stored data without echoing it.

The Product Owner accepted this read package on 2026-12-15 with generated `readPropertyAttributes`. It adds no write, clearing, adoption, history or type-change acknowledgment operation. Native Demo PR-SN4J346F demonstrates an empty field, a deprecated-definition false value and saved-version selection with newer metadata; reading does not change Property/value/version/Audit. Exact schemas belong to OpenAPI/generated client and evidence to PROGRESS.

## Property Attribute set/edit/clear

`PATCH /api/v1/admin/properties/{propertyId}/attributes` accepts strict `{ expectedPropertyVersion, changes }`. The batch has 1–100 unique definition IDs and explicit `set`, `clear` or `adopt` operations. Set supplies definitionId, definitionVersionId and a bounded string/boolean/string-array value; clear supplies only definitionId. Omitted fields are untouched. Unknown query/body/identity fields, duplicate definitions and invalid values are rejected. The existing JSON/media/size boundary applies. Response200 contains only propertyId, propertyVersion, updatedAt and changed.

Catalog rechecks live authorization before lookup/no-op, locks actor/session then Property then sorted Definition roots, and validates the whole batch before writes in a ReadCommitted transaction. First entry/re-entry requires the latest applicable version; existing values must use their saved version and cannot adopt a newer version through set. Deprecated definitions allow clear only. Missing resources return404; stale Property/definition versions, inapplicable or deprecated set operations and archived Properties return409. Invalid stored rules/values fail closed. Draft required-field completeness remains a publication concern.

Numeric-equivalent strings and identical multi-select key sets are no-ops under the same rules; exact text/boolean/date comparisons remain unchanged. No-op preserves stored representation, rows, timestamps, Property version and Audit, but stale Property versions still conflict. Clear of an already empty known field is also a no-op at the current Property version. A real batch increments Property version once, retires replaced/cleared immutable records, inserts set values with the actor/timestamps and appends one `property.attributes.updated` Audit atomically. Audit contains business code, versions and definition/version IDs without values or labels. Downstream failures roll back every write. A real change at counter exhaustion returns503; a valid no-op still succeeds. Uncertain responses require reading current state before explicit resubmission, not automatic retries.

The Product Owner accepted this package on 2026-12-15. Core Property editing now returns409 before writes if a type change would require retiring current values without confirmation; missing Type404 and compatible values retain their prior behavior. Explicit adoption is described below; type-change acknowledgment and Next controls remain separate packages. OpenAPI/generated `writePropertyAttributes` owns exact transport shapes; PROGRESS owns test/native evidence.

### Explicit Attribute Definition version adoption

The same PATCH batch supports `operation: adopt` with definitionId, definitionVersionId and an explicit value. It requires a current value and a different latest applicable target version on an active definition. The saved value is checked against saved-version rules; the requested value is checked against target rules. Missing current value, same/older/non-latest target, deprecated or inapplicable definitions return409. Invalid target values return400; corrupt rules or a forbidden cross-version data-type change fail closed with503. Set cannot adopt implicitly, and adoption does not restore retired records.

A definition-version transition is a real change even if the value is semantically equivalent. It retires the preceding record, creates the target-version value and records `operation: adopt` plus from/to version IDs in the same safe Audit/Property-version transaction. Adopt may mix atomically with set/clear for other definitions; duplicate definition IDs remain rejected. Stale Property versions, authorization, counter exhaustion and rollback follow the existing batch contract. Repeating adoption of the now-current version returns409; ordinary equivalent set remains a no-op.

The Product Owner accepted adoption on 2026-12-16 after 282 tests and native Demo PR-TN2EVYFG verification. It adds no route, service, provider, module or migration. Type-change impact/acknowledgment and Next controls remain separate work.

### Property Type-change impact preview

`POST /api/v1/admin/properties/{propertyId}/type-change-preview` accepts strict `{expectedPropertyVersion,targetPropertyTypeId}` with Catalog page/pageSize query parameters. It is a private/no-store read under live Catalog authorization. One authorized RepeatableRead snapshot supplies Property version, target names, total count, affected saved-version labels/identities and a full-set SHA256 confirmationKey. Affected means a current non-retired value whose saved definition version does not apply to the target Type, including deprecated definitions. Latest-version applicability cannot reinterpret a saved value. No raw values, owner contacts or private Property facts are returned.

The key binds Property identity/version, target identity/metadata and all affected immutable value IDs, independently of pagination. It is a freshness fingerprint, not authentication or proof of viewing. Zero impacts returns null/false, including the same retained archived Type. Missing/archived Property or missing target returns404; stale Property or a different archived target returns409. Preview writes no Property/value/version/timestamp/Audit. Product Owner accepted the read package on 2026-12-16 after 288 tests and native Demo PR-93YHMAET verification. Current PUT still rejects retirement-requiring changes; explicit confirmation mutation and Next controls remain separate work. OpenAPI/generated client owns exact shapes; PROGRESS owns verification evidence.

### Confirmed Property Type change

The existing versioned PUT accepts optional `attributeRetirementConfirmation` equal to the preview key. Under live authorization and the existing ReadCommitted boundary, lock the Property then target Type, recompute the authoritative whole impact set and compare the key before writes. Missing, stale, wrong-Property, wrong-target or unsolicited confirmation returns409; malformed confirmation returns400. No-impact changes need no key. Resolve reference/lifecycle checks before retirement. Retire exactly the non-applicable saved-version values, update Property/Type/version once and append the same `property.updated` Audit atomically. A downstream error or mismatched locked-write count rolls everything back. Audit contains retired IDs/count/key without values or labels. Compatible values and historical payloads stay unchanged; changing Type back never restores values. After an uncertain response, read current state before explicitly resubmitting.

Product Owner accepted on 2026-12-16 after 296 tests, generated-contract/Next compatibility and native Demo PR-S85Q9D26 verification. Preview output remains compatible. No route, migration, provider or automatic adoption was added; Next controls remain separate work.

### Next Property Attribute read page

The private Thai-only page `/th/back-office/properties/{propertyId}/attributes` uses generated `readPropertyAttributes` from the Next server with no-store and an explicit display projection. It renders saved-version labels/options and exact values, including false and explicit empty values, while distinguishing absence. Deprecated/newer-version notices do not mutate state. Core/attribute versions must agree or the page asks for a manual reload. Existing workspace pagination/loading/error conventions apply; Catalog list and core editor link here. Unused English/rule/provider/value-version/creator identities are not rendered. This adds no BFF write route. Product Owner accepted on 2026-12-16 after 296 tests, SSR authorization/privacy/read-only smoke, native Demo PR-62JK4FH7 and Chrome360/1440 verification. Set/edit/clear/adoption and Type-change review controls remain separate packages.

### Next Property Attribute set/edit/clear

The same private page supports `edit=1`; read view remains available. GET `/api/properties/{propertyId}/attributes` supplies a bounded editor projection with saved version ID, Thai metadata and allowlisted UX rule hints. PATCH forwards the generated Nest write contract through the existing Catalog mutation boundary with a96KiB stream limit, preserving the4096byte default for previous consumers. Origin/session/UUID/query/media/size checks run at BFF; Nest rechecks authorization, validation, version and atomicity. Success returns empty200 with no-store, then the UI reads authoritative state; it never increments Property version locally.

Under ATTR-UI-Q01:A, RHF/Zod sends only changed definitions from the current page as one set/clear batch. Add and clear are explicit, so blank text/empty selections/false do not become implicit clears. Saved-version options/rules remain selected and deprecated values allow clear only. Client format/text/date/option checks improve feedback; exact numeric bounds/integer decisions remain in Nest. Dirty navigation asks before losing input; pending prevents duplicate submissions/navigation. Stale or uncertain responses keep drafts and require explicit reload/discard review before resubmission. No automatic value adoption is exposed. Product Owner accepted on 2026-12-16 after296tests, expanded BFF/SSR smoke and native/Chrome360–1440 verification, including an actual commit whose response was masked503 and safely reconciled without another Audit. PROGRESS owns detailed evidence. Adoption and core Type-change confirmation UI remain separate packages.

### Next explicit Attribute version adoption

Under ADOPT-UI-Q01:A, the editor projects bounded candidate-version metadata through the existing private read path. A per-field review compares saved/target metadata and validates an explicit proposed value; confirmation stages only a local adopt intent. The existing current-page Save sends adopt/set/clear changes atomically through generated `writePropertyAttributes`. Later input edits retain the staged target version, while Cancel and Undo preserve their existing draft semantics. No per-field immediate write, automatic metadata adoption or new HTTP endpoint is introduced. Target conflicts and uncertain responses retain the draft and require manual reload/discard before another write. Product Owner accepted on 2026-12-16 after296tests, BFF/SSR smoke and native/Chrome verification; see PROGRESS for evidence. Core Type-change confirmation UI remains separately scoped.

### Next confirmed Property Type change

Under TYPE-UI-Q01/Q02:A, core Save captures the validated draft and, when the Type differs, calls private POST `/api/properties/{propertyId}/type-change-preview` through the generated Nest client. The BFF enforces origin/session/UUID/query/media/body-size boundaries and projects only Thai saved-version labels/counts, target identity/name and the confirmation fingerprint. Preview does not write. A no-impact result continues the requested PUT without a key; affected values require an explicit paged review and confirmation for the captured snapshot. Cross-page fingerprint/Property/target mismatches block confirmation. Cancel retains draft and restores Save focus. Pending prevents duplicates; stale or uncertain writes, including network rejection after commit, require manual latest-state recovery before retry. Product Owner accepted on 2026-12-16 after296tests, HTTP/SSR smoke and native/Chrome360–1440 verification. No Nest endpoint, migration or generated contract changed; PROGRESS owns detailed evidence.

## Versioning

- Start with `/v1`; additive compatible changes stay in v1.
- Breaking public/admin contract changes require migration/deprecation plan and generated-client update.
- CSV templates are independently versioned and rejected with actionable guidance when unsupported.
