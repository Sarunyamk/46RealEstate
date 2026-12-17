# Logical Data Model

This is a logical model. Physical Prisma/PostgreSQL design may consolidate tables where constraints and ownership remain equivalent.

## 1. Property Hierarchy

```text
Project (optional)
  └─ Building (optional, many)
      └─ Property / Unit associations

Property
  └─ Unit (optional, many)
      └─ Listing (sale/rent/transfer)

Property
  └─ Listing (whole property)
```

- Project: named development such as condominium project or housing estate.
- Building: physical building in a project or standalone.
- Property: independently brokered asset, including a single condominium room, house, land or whole building. A standalone room does not require a brokered building Property.
- Unit: separately transactable subdivision of a larger managed Property, such as a room within a whole apartment building. Physical room type alone does not determine this boundary. See [ADR-0022](../adr/0022-model-brokered-assets-as-properties.md).
- Listing always references a Property and may additionally target one Unit. A null Unit means whole-property offer.

## 2. Core Entities

### Project

`id`, `code`, localized names, developer optional, public location, status, timestamps.

Under `PROJECT-Q01: B`, both Thai and English Project names are required from creation. `PROJECT-Q02: A` assigns immutable unique `PJ-` + eight characters from `23456789ABCDEFGHJKMNPQRSTUVWXYZ` to the server, with bounded collision retry. Archived Projects retain their codes. `PROJECT-Q03: A` allows archive while keeping existing Property references readable, forbids new assignments to archived Projects and does not change Property or Listing status automatically.

The initial `projects` root (migration `20261214070000_project_context_root`) introduced identity/code, both names, creator, createdAt/updatedAt and nullable archivedAt. Developer and location remain separate scope. Nest Project create/list generates server-owned PJ codes and commits project.created atomically. Building/Property references and active-reference eligibility are implemented under the context rules below; Project archive commands remain a separate package. Nonblank names, the agreed code format, restricted creator references and immutable identity/creator/creation time are database invariants. Display names are not unique identifiers.

Product Owner accepted the Project concurrency schema foundation on 2026-12-16. Migration `20261216010000_project_edit_version` adds a required positive Int32 `version` starting at1 for existing and new Projects. It is an optimistic-concurrency counter, not a historical snapshot or timestamp replacement; storage does not increment it automatically. Future owned Nest edit/archive commands must authorize, compare/increment and append Audit atomically. This schema package changes no HTTP projection, generated client or Next UI. PostgreSQL concurrency/rollback/populated-upgrade tests and local canonical JSON-text digests verify preserved prior business columns/references/Audit; PROGRESS owns detailed evidence. Project detail/edit/archive commands remain separately reviewed work.

Product Owner accepted Nest Project detail/name editing on 2026-12-17 under PROJECT-EDIT-Q01/Q02:A. Detail includes version and nullable archive timestamp, including archived records for read-only reference. Real active name edits compare/increment version and append safe project.updated Audit in the same transaction; current-version no-ops preserve metadata, stale/archived edits fail, and exhaustion blocks real changes. Referenced Project names can change centrally without rewriting child facts/relationships/timestamps/versions. Create/list shapes remain unchanged and no migration is added. Native Demo PJ-EHR6UGR6 reaches version2 with one edit Audit while all preceding records and its child records remain unchanged; PROGRESS owns evidence. Next editing and archive commands remain separate packages.

### Building

`id`, optional `projectId`, localized name, building facts, public/private coordinates, timestamps.

Under `BUILDING-Q01/Q02/Q03: A`, Building creation requires Thai and English names; the server owns an immutable unique `BL-` code with eight characters from the PR/PJ alphabet and bounded collision retry. Archive retains the code and existing references, forbids new assignments and does not cascade to Property/Listing status. A Building may belong to a Project or stand alone; it does not imply a brokered Property.

The implemented `buildings` root (migration `20261214150000_building_context_root`) stores UUID/code, both names, optional Project reference, creator, createdAt/updatedAt and nullable archivedAt. Creator and Project foreign keys restrict deletion/update; identity/code/creator/creation time are immutable. Names are nonblank display labels and may repeat in different or the same Projects. Building facts, location and Property/Unit associations follow in separate packages. The schema foundation introduces no workflow; Nest Building create/list now generates server-owned BL codes and commits building.created atomically. New assignments lock and validate an active Project, while existing archived Project associations remain readable. Archive commands and Property/Unit associations follow in later reviewed packages.

### Property

`id`, immutable `propertyCode`, `propertyTypeId`, optional Project or Building context, canonical area sqm, private/public location and coordinates, optional location override reason, status, creator, timestamps.

Under `REL-Q01/Q02: A`, a Property may be standalone, directly in a Project without a Building, or in a Building. The physical references are nullable `directProjectId` and `buildingId`, with at most one populated. A Building-linked Property reads its Project only from Building.projectId; it cannot override that membership, and a standalone Building implies no Project. This membership rule is distinct from the separately governed location-coordinate override. See [ADR-0023](../adr/0023-derive-property-project-through-building.md) for the normalization and concurrency trade-off.

Project/Building references restrict deletion and identity updates. Building.projectId cannot change while any Property references that Building, including archived Properties; unchanged membership and ordinary Building name/archive edits are unaffected. A value-preserving parent write fences concurrent Property assignments against Building moves, including stale RepeatableRead transactions, without modifying Building business values or timestamps. The buildingId index supports this reference guard. Nest Property creation now validates active Type, optional Building and effective Project under locks and commits normalized references with property.created atomically. Lock order is actor/session, Type, optional Building FOR UPDATE, then effective Project FOR SHARE; taking the Building write lock initially avoids lock upgrades against the schema fence. Private lists preserve current labels/archive flags of existing references. Next context intake/list UI is implemented using the generated contract and private display projections. Existing-Property context editing is implemented through the reviewed versioned update workflow below; room facts, location, Unit and Listing remain separate packages. Existing Properties migrate with both references null.

Under `CATALOG-Q02: A`, initial draft intake requires an internal name and Property Type only; the system supplies identity, code, creator and timestamps. Area, room facts, location and attribute completeness are checked when required by later workflows, especially publication. Internal names are not bilingual Listing titles and must not automatically become Public content. `CATALOG-Q03: A` assigns code generation to the system and keeps an optional legacy reference separate from immutable Property Code. The legacy reference is descriptive, not a unique import identity or a replacement for namespaced external IDs.

The first physical foundation adds only the independently brokered Property root. Project/Building/Unit relations, room facts, location/private contact storage, Attribute Values and Listing/publication fields follow in separate reviewed packages. Catalog archive is separate from Listing publication status; no public offering is created by inserting a Property.

The implemented `properties` root has a UUID identity, unique immutable business code, internal name, restricted Property Type/creator references, optional legacy reference and `numeric(18,6)` area, creation/update timestamps and nullable archive timestamp. Supplied area must be positive and finite; omitted area remains unknown rather than zero. Names and supplied legacy references cannot be blank. An owned database trigger preserves ID/code/creator/creation time; archived rows retain their code. Migration `20261214030000_property_catalog_root` does not modify existing business rows. Nest owns code generation; its business format is not implied by the original schema Demo fixture code.

Nest Catalog intake now generates `PR-` codes under `CATALOG-Q04: A` and appends `property.created` atomically. Migration `20261214050000_property_catalog_capability` adds Catalog management to existing Admin/Superadmin/Manager bundles without changing individual overrides. Private read models include current creator display names while preserving immutable creator IDs. See the API contract for intake/list/type-choice behavior; the original schema Demo code is retained as a legacy fixture.

Under `PROPERTY-EDIT-Q01: A`, Draft Property editing covers the existing internal name, Property Type, area, legacy reference and exclusive Project/Building context. Immutable identity/code/creator/createdAt remain protected. The concurrency foundation adds a positive integer `version` starting at 1 for existing and new Properties; the Nest edit command compares the loaded version and atomically increments it with a real change and its Audit Event. It is a concurrency counter, not a historical snapshot or a replacement for timestamps. Nest detail/update now enforce Catalog authorization and current-version edits. Identical current-version facts do not change timestamps/version or append an Audit Event. Stale versions and archived Properties cannot be edited. Retained archived references remain valid; newly selected Type/Building/effective Project must be active. The accepted Next editor consumes the generated detail/update contract through its BFF and shares create/edit fields. It shows immutable attribution read-only, preserves current archived references and keeps local input on conflict until the user explicitly adopts a newer snapshot or refreshes stale choices at the same version. UI behavior does not replace Nest concurrency or reference policy.

Under `FACT-Q01/Q02: A`, Property additionally owns optional `bedrooms`, `bathrooms` and `floorLabel` as Core Property Fields. Counts are nonnegative integers: zero bedrooms means Studio/no separate bedroom, zero bathrooms means no bathroom, while null means unknown. Draft intake does not require these facts and existing rows must not be backfilled with zero. Counts use nullable PostgreSQL integers without defaults; storage admits 0 through Int32 maximum. The floor label is optional short display text (up to 32 characters), such as 12, 12A, G, M or B1; supplied text cannot be whitespace-only. It is neither a numeric floor range nor total storeys of a house/building, and is distinct from the private unit identifier. These facts do not publish themselves. Attribute Definitions may not shadow these Core keys; reserved aliases are checked at the Nest boundary and by a database constraint, including deprecated definitions. A pre-existing collision aborts the complete migration for explicit reconciliation without automatic deletion/renaming. The accepted storage foundation (migration `20261215060000_property_room_floor_facts`) implements these nullable fields, CHECK constraints and reserved-key protection. Nest create/list/detail/versioned editing of room facts is implemented and accepted. Optional intake defaults to unknown; update omission preserves locked current facts for older clients and explicit null clears them. The application returns a normalized snapshot for persistence and shares the existing authorization/no-op/version/Audit workflow. The accepted Next create/edit UI, private recovery projection and table summary now include these facts. Blank inputs map to null, numeric zero remains zero, and all nine editable facts are sent explicitly. Older six-field clients remain compatible through Nest omission preservation. Adding nullable columns must preserve existing identity/context/area/version/attribution/timestamps and Audit Events.

The accepted Nest Draft Property archive command reuses archivedAt/version: authorization and actor/session locks precede the Property lock, an active current-version transition increments version and sets archive/update timestamps with one Audit Event, and authorized already-archived retries do not rewrite metadata or append another event. It preserves identity, facts and context without touching parents; normal list/detail reads exclude archived Properties. Active stale/archive-at-exhausted-counter requests fail without a change. This introduces no schema migration, hard delete, restore or publication transition. The accepted Next confirmation captures a fresh private name/code/version projection and sends expectedVersion through its BFF. It displays retained identity without exposing UUIDs, requires explicit review after a stale response and supports authorized manual retries without creating another archive event. This UI adds no persistence fields or lifecycle transitions.

### Unit

`id`, `propertyId`, immutable `unitCode`, private unit identifier, floor/position where approved, canonical area sqm, status, timestamps. Exact unit number is private by default.

### Listing

`id`, immutable `listingCode`, `propertyId`, optional `unitId`, transaction type, publication status, transaction status, assignee, creator, published/closed timestamps, hot-property configuration.

Each transaction type has owned terms:

- SaleTerms: sale amount/currency
- RentalTerms: monthly rent, deposit, advance rent, minimum lease, available-from
- TransferTerms: transfer amount, ongoing rent/costs, included items summary

Do not use one ambiguous `price` field.

### ListingTranslation

Unique `(listingId, locale)`: title, slug, summary, description, SEO title/description and approved status. Both `th` and `en` must pass review before Publish.

## 3. Dynamic Property Schema

### PropertyType and Group

PropertyType belongs to a controlled group: Residential, Building/Investment, Commercial, Industrial, Hospitality, Land or Other.

The physical `property_types` table stores a unique canonical key, `group_key`, Thai/English names, creator, `created_at`, `updated_at` and nullable `archived_at`. Archiving keeps the key reserved. PostgreSQL enforces nonblank names, canonical keys and the creator reference.

The archive command preserves the row and its existing names, group and creator. It sets `archived_at`/`updated_at` and records `property.type.archived` atomically. Archived types are excluded from the active management list and cannot be edited. Authorized retries leave timestamps and audit unchanged. No restore command is implemented in this work package.

### AttributeDefinition

Stable key, labels/help text per locale, data type, required flag, options, unit, applicable types, public visibility, filterable, searchable, comparable, sort order, validation, lifecycle/version.

The Attribute Definition foundation separates stable identity (`attribute_definitions`) from numbered snapshots (`attribute_definition_versions`). Each snapshot owns its bilingual labels/help/unit, approved data type, text presentation, required/visibility/discovery flags, order and bounded validation configuration. The stable definition owns the unique canonical key, creator, timestamps and optional deprecation timestamp. A new numbered snapshot preserves the previous snapshot for future Attribute Value references; no value storage or HTTP editor is introduced in this foundation package.

Version-owned options (`attribute_options`) have canonical keys, bilingual labels and order. Explicit applicability rows (`attribute_type_assignments`) associate a snapshot with one or more Property Types without changing database columns. Options and applicability have `createdAt`; stable definitions have `createdAt`/`updatedAt`, and snapshots have creator/`createdAt`. Nest creation now enforces eligible actors, active distinct types, reserved core keys and type-specific validation, and commits the first snapshot and Audit Event atomically. Type rows are share-locked against concurrent archive. Nest updates append a new numbered snapshot, retaining every earlier snapshot/options/applicability row. Key and data type remain fixed from creation under ATTR-Q02: A. Full editable snapshots use expectedVersion to reject stale writers; unchanged content creates no version or Audit Event. Existing archived type assignments may be retained, but newly assigned types must be active. Root updatedAt and revision Audit commit atomically.

The HTTP create contract uses decimal strings for NUMBER bounds, strict per-type validation objects and public visibility before enabling discovery flags. Limits and reserved keys are owned by [the module constants](../../apps/api/src/modules/property-schema/attribute-definition.constants.ts); the exact HTTP shape is owned by Nest/OpenAPI. The management list returns each active definition's latest snapshot and preserves historical applicability references when an associated Property Type is later archived. Assigned type summaries include current bilingual names and archive flags for editor display; the IDs and summaries are derived from the same assignment relation.

Definition and option sort orders are bounded to nonnegative PostgreSQL Int32 values by the HTTP schema, so overflow is rejected before persistence. The Next create editor uses the generated contract through its BFF and supports all six approved types; Nest and Next snapshot editing are implemented; Nest and Next deprecation are implemented. Deprecation changes only stable identity lifecycle timestamps with an atomic Audit Event, preserves all historical rows, reserves the key and prevents later revisions. Authorized retries do not change timestamps or add audits. The Next editor captures the initial snapshot with expectedVersion, keeps archived assigned-type names visible, and preserves unchanged stored configuration to avoid unnecessary revisions.

Public/filterable/searchable/comparable and required flags default to false. Validation configuration is a bounded JSON object, not executable rules. Referenced definitions, snapshots, options and types use restricted deletion to preserve historical identity. The supported data types follow [FR-A03](../product/feature-requirements.md#fr-a03-dynamic-property-schema); short/long text is a presentation flag on the text type.

### AttributeValue

References Property or Unit plus AttributeDefinition and stores a validated value. The initial physical implementation supports Property subjects through the separate value table described below; Unit storage follows its own model review. The model must provide:

- validation against definition and version
- uniqueness per subject/definition
- query/projection support
- auditability
- no arbitrary executable expressions

Changing a populated definition's data type is prohibited. Deprecate and migrate to a new definition.

Under `VALUE-Q01/Q02: A`, saved values retain their exact definition version. New definition versions do not rewrite or erase existing values. Non-applicable values are retired before a Property Type change and remain historical; changing the type back does not restore them. Explicit reuse/adoption must validate again. [ADR-0024](../adr/0024-retain-versioned-property-attribute-values.md) chooses separate Property-owned records with immutable payload/version identity, bounded JSONB, restricted references and one current record per Property/definition. Replacements retire and insert within the Catalog versioned write/Audit transaction. The initial storage package adds no Unit association, HTTP value mutation or public projection; Nest validation/reconciliation and Next controls require separate review.

The Product Owner accepted migration `20261215070000_property_attribute_values` on 2026-12-15. Its `property_attribute_values` rows contain Property/definition/exact-version identity, creator, JSONB value, createdAt/updatedAt and nullable retiredAt. A composite foreign key prevents mismatched definition/version references. A SQL partial unique index permits only one non-retired row per Property/definition while retaining all historical rows. Payload/identity/creation metadata cannot be changed; retirement is irreversible and history cannot be hard-deleted. Replacement requires retirement plus insertion in the owning transaction. The storage envelope permits bounded strings, booleans or flat string arrays; decimal and date-only representations use strings. Exact type/options/range/date validation remains a Nest responsibility, not a guarantee supplied by the JSON column.

SQL guards serialize value intake and type changes on the Property and reject incompatible type changes until non-applicable current values are retired. These writes use the Catalog ReadCommitted boundary; snapshot-isolated variants fail closed. Migration/upgrade and rollback/concurrency tests pass, and native deployment preserves all rows in 16 existing business tables, including 30 Properties, without inventing Attribute Values. The new table starts empty. Storage acceptance does not authorize bypassing the future versioned Nest workflow to populate it.

The Property Schema-owned value validator was accepted on 2026-12-15. It shares constraints and exact decimal handling with Attribute Definition intake/revision and validates only the rules supplied for a selected saved version. It preserves strings/booleans/selection order, rejects implicit coercion and does not interpret null or undefined as clearing. It does not select a version, authorize, check deprecation or write data. Under VALUE-Q03/Q04/Q05: A, Catalog set/edit/clear now uses saved-version rules, prohibits edits/new entries for deprecated definitions while allowing explicit clearing, and blocks a core type change requiring attribute retirement until explicit acknowledgment is supported. Explicit adoption is implemented below; the acknowledgment workflow remains a separate package.

The accepted Catalog attribute-read projection includes applicable empty fields and current values, using the saved definition version when populated. Current values on deprecated definitions remain readable; retired values are never restored. Available newer metadata is separate from adoption. The read uses the existing authorized RepeatableRead transaction and Property Schema rule/value validation, without writing state. Native read Demo seeding adds one labelled Property with two current values and one retired value after the initially empty storage checkpoint; 30 preceding Properties and Project/Building rows are preserved. The separately accepted write package described below adds set/edit/clear; type-change acknowledgment and Next controls remain separately reviewed work.

The Product Owner accepted atomic Attribute Value set/edit/clear on 2026-12-15. Within the Catalog ReadCommitted actor/session → Property → sorted Definition-root lock boundary, validate all requested changes before incrementing the Property once, retiring old immutable records, inserting replacements and appending one safe Audit Event. Missing batch fields are untouched. New/re-entered values require latest applicable versions; current values retain their saved versions. Numeric and multi-select semantic equivalents preserve the stored representation without history/version/time/Audit writes. Explicit clearing retains history, including deprecated-definition values. A downstream error rolls back the complete batch. Native API Demo PR-HDZR7H2Z reaches version4 with two current/three retired rows and three attribute Audit Events, preserving 31 preceding Properties and three existing value rows. No schema migration was needed.

The Product Owner accepted explicit version adoption on 2026-12-16. It uses the existing Property version, immutable values, retirement timestamp and Audit transaction without a migration. A current value can move only to the different latest applicable definition version after the operator supplies a value valid under target rules. Validate the old value under its saved rules; never reinterpret it through the new options or constraints. A version transition retires/inserts even when the value is semantically equivalent, preserving the complete prior payload/version identity. Safe Audit metadata distinguishes adopt from set/clear. Native Demo PR-TN2EVYFG reaches Property version3 with two current/two retired values and two attribute Audit Events while preserving 32 preceding Properties and eight existing value rows.

The Product Owner accepted read-only Type-change impact preview on 2026-12-16 under VALUE-Q05. It projects current values using saved-version applicability and returns affected identities/labels without payloads. A stateless full-set fingerprint binds the Property/version, target metadata and affected immutable record identities; it creates no preview table or mutation. Existing PUT still blocks unconfirmed retirement. Native Demo PR-93YHMAET has two current values at Property version2; preview preserves all rows/Audit and all 33 preceding Properties/12 values. Confirmation and atomic retirement remain the next separately reviewed package.

The Product Owner accepted confirmed Type-change mutation on 2026-12-16 under VALUE-Q02/Q05. The same PUT now compares the full-set preview fingerprint under Property/target locks, retires exactly the non-applicable saved-version records and commits one core Property version/update/Audit together. It preserves compatible values and cannot reactivate history when Type changes back. No migration or preview storage was added. Native Demo PR-S85Q9D26 reaches version4 with one current compatible false value, one retired TEXT value and two core update Audits, while preserving 34 preceding Properties/14 values and parent rows. Next review controls remain a separate package.

Product Owner accepted the read-only Next Attribute page on 2026-12-16. Its display projection reads the saved-version model without changing Property/value/Audit state; it does not expose historical retirement records or adopt newer versions. Native Demo PR-62JK4FH7 provides eleven fields/eight current values at Property version2 across all six types, preserving 35 preceding Properties/16 values and parent rows. No storage or API change was needed. Editing/adoption and Type-change controls follow separately.

Product Owner accepted the Next current-page Attribute set/edit/clear form on 2026-12-16 under ATTR-UI-Q01:A. It uses the existing versioned atomic Nest workflow and immutable history without a storage/API migration. Explicit blank/empty/false values remain distinct from clear, and UI retries cannot silently adopt metadata or restore retired records. Native review Demo PR-2EYVBJE5 reaches version6 with9current/8retired values and5 Attribute Audits; saved-version identities and exact numeric representation remain intact, and37 preceding Properties/41 values and parent rows are preserved. UI adoption and Type-change review remain separately gated.

Product Owner accepted the Next explicit Attribute adoption UI on 2026-12-16 under ADOPT-UI-Q01:A. Preparing a candidate is local draft state; only the current-page atomic Save invokes the existing Nest version/history transaction. Same-value adoption still creates a version transition, and stale targets or invalid mixed batches do not partially persist. No storage or API migration was needed. Native write QA and an untouched review Demo verify these boundaries; PROGRESS owns their identities and preservation evidence. Type-change review controls remain separate work.

Product Owner accepted the Next confirmed Type-change UI on 2026-12-16 under TYPE-UI-Q01/Q02:A. Preview/review is read-only; explicit confirmation invokes the existing atomic core update/retirement transaction for the captured draft. Compatible values remain current, affected saved-version values become historical and changing Type back never reactivates them. A no-impact preview sends no retirement key. Native/Chrome checks verify eleven affected values across two pages, retained compatible false, concurrent conflicts and manual recovery after a committed response is lost. No schema or storage change was needed; PROGRESS owns Demo and preservation evidence.

## 4. Location and Nearby Discovery

### GeographicArea

Stable code, localized name, area type, optional parent and lifecycle. It represents province, district/amphoe, subdistrict/tambon or curated neighborhood hierarchy; boundaries are optional and not required for MVP.

### PointOfInterest

Stable code, category, localized name, latitude/longitude, optional GeographicArea, public source/reference, active status, verified timestamp and lifecycle. Supported MVP categories include Transit Station, School, University, Hospital, Shopping Mall, Park, Business District, Airport and Other.

### TransitLine / TransitStationLine

TransitLine stores stable line code, localized name and display metadata. TransitStation is a PointOfInterest and joins one or more TransitLines with station code/order; a Listing never stores repeated station/line text.

### NearbyPlaceRelation

References one location owner (`Project` or standalone `Property`) and one PointOfInterest. Stores approximate straight-line distance, optional routed walking distance/duration, calculation method/version, calculated/verified timestamps and optional review status.

- Project relations are inherited by its Property/Unit search projection unless an explicit Property location override exists.
- Approximate distance is provider-free and labelled as approximate in public UI.
- Routed values come from a replaceable DistanceCalculator port and never overwrite the approximate value silently.

### DiscoveryCollection

Stable key, localized title/summary, mode (Manual or Dynamic), approved query rules or ordered Listing references, placement, schedule, fallback, publication status and SEO Landing Page reference.

## 5. Media

### MediaSource

Drive file/folder identity, source URL, permission/import status, checksum and timestamps. Never exposed publicly.

### MediaAsset

Object-storage key, media type, dimensions, checksum, variants, processing status and ownership/reference metadata.

### PropertyMedia

Property/Unit association, cover flag, sort order, localized alt text, role such as gallery/floor-plan/social.

## 6. People and Access

### InternalUser

Identity, active status, invitation/session metadata and profile. Password data is only versioned encoded hash; never plaintext.

### Role / Capability / UserGrant

Roles are bundles; authorization evaluates capabilities. Superadmin grant has protected invariants.

The implemented Manager Property Schema override uses the existing `user_grants` key `(user_id, capability_key)`. DENY persists an override with creation/update timestamps; DEFAULT removes it and inherits the role bundle. Legacy ALLOW remains readable but cannot be created by this workflow. A real change updates the Internal User timestamp and appends `user.grant.changed` atomically; no-op changes neither. Sessions and identity links are retained. See [Roles and Permissions](../product/roles-permissions.md) for scope and authorization policy.

Migration `20261211100000_user_grant_management_capability` provisions `user.grant.manage` for existing Admin/Superadmin roles without changing individual grants. Roles created after migration must receive their approved capability bundle during provisioning; the migration does not create roles.

### AgentProfile

Optional public fields: localized title/bio, photo, phone, Email, LINE, languages and visibility flags. Being a Listing Assignee does not grant edit access.

### PropertyContact

Private owner/coordinator name, phone, source and internal notes. This is property operations data, not CRM. Access is least-privilege.

## 7. Inquiry

`id/reference`, type, name, phone, message, locale, optional listingId, source context, privacy notice version, optional marketing consent record, status (New/Contacted/Closed/Spam), timestamps.

No assignee, pipeline, commission or revenue fields in MVP.

## 8. Content

- ContentPage and translations
- CaseStudy and translations/media
- Article/AreaGuide and translations/category/author/media
- SeoLandingPage and translations/query definition
- DiscoveryCollection and localized presentation/placement
- Redirect for old localized slugs
- SiteSetting for approved business-configurable values

## 9. Audit and Async

### AuditEvent

Actor, capability/role context, action, target, result, safe before/after summary and correlation ID. `occurredAt` records when the action happened. `createdAt` records when it was stored. Audit is append-oriented and separate from application logs.

Internal User account-management events preserve the target's role at the time of the action. Role-change events also record the previous and new roles. This preserves the authorization boundary for historical events when the target's current role changes.

### OutboxEvent

Event type, aggregate identity/version, payload, occurred/processed timestamps, retry state and idempotency key.

### ImportBatch / ImportRow

Template version, uploader, file identity, preview/validation status, row result/errors and confirmation/audit timestamps.

## 10. Invariants

- Codes are immutable and unique.
- Listing references exactly one Property and at most one Unit belonging to that Property.
- Publication and transaction statuses are independent.
- Public search requires Published + Available.
- Closed/Archived never becomes public through stale search/cache.
- One Property/Unit may have simultaneous Sale, Rental and Transfer Listings.
- Bilingual approved translations, cover media and required attributes are prerequisites to Publish.
- Canonical area is decimal sqm; land display conversions are derived.
- Currency uses decimal amount plus ISO currency code, never float.
- Time is stored as UTC and rendered by locale/timezone.
- Private address/contact/notes never enter Typesense, public API, analytics or rendered HTML.
- Geographic identity and POI relationships are core data, never free-form Dynamic Attributes.
- A Listing does not own POI or distance data; it receives the Project/Property location projection.
- Public distance states whether it is approximate or routed and retains calculation freshness.
- A Property in a Project inherits the Project discovery coordinate unless an audited override is present.
- Discovery Collection results always reapply Published + Available at read time.
- Published records are archived, not hard-deleted.
