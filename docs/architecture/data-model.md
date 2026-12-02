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
- Property: primary managed real-estate asset such as house, land or whole building.
- Unit: separately transactable subdivision such as condominium/apartment room.
- Listing always references a Property and may additionally target one Unit. A null Unit means whole-property offer.

## 2. Core Entities

### Project

`id`, `code`, localized names, developer optional, public location, status, timestamps.

### Building

`id`, optional `projectId`, localized name, building facts, public/private coordinates, timestamps.

### Property

`id`, immutable `propertyCode`, `propertyTypeId`, optional `projectId/buildingId`, canonical area sqm, private/public location, status, creator, timestamps.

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

### AttributeDefinition

Stable key, labels/help text per locale, data type, required flag, options, unit, applicable types, public visibility, filterable, searchable, comparable, sort order, validation, lifecycle/version.

### AttributeValue

References Property or Unit plus AttributeDefinition and stores a validated value. Physical design may use JSONB under an aggregate or a value table; either approach must provide:

- validation against definition and version
- uniqueness per subject/definition
- query/projection support
- auditability
- no arbitrary executable expressions

Changing a populated definition's data type is prohibited. Deprecate and migrate to a new definition.

## 4. Media

### MediaSource

Drive file/folder identity, source URL, permission/import status, checksum and timestamps. Never exposed publicly.

### MediaAsset

Object-storage key, media type, dimensions, checksum, variants, processing status and ownership/reference metadata.

### PropertyMedia

Property/Unit association, cover flag, sort order, localized alt text, role such as gallery/floor-plan/social.

## 5. People and Access

### InternalUser

Identity, active status, invitation/MFA/session metadata and profile. Password data is only versioned encoded hash; never plaintext.

### Role / Capability / UserGrant

Roles are bundles; authorization evaluates capabilities. Superadmin grant has protected invariants.

### AgentProfile

Optional public fields: localized title/bio, photo, phone, Email, LINE, languages and visibility flags. Being a Listing Assignee does not grant edit access.

### PropertyContact

Private owner/coordinator name, phone, source and internal notes. This is property operations data, not CRM. Access is least-privilege.

## 6. Inquiry

`id/reference`, type, name, phone, message, locale, optional listingId, source context, privacy notice version, optional marketing consent record, status (New/Contacted/Closed/Spam), timestamps.

No assignee, pipeline, commission or revenue fields in MVP.

## 7. Content

- ContentPage and translations
- CaseStudy and translations/media
- Article/AreaGuide and translations/category/author/media
- SeoLandingPage and translations/query definition
- Redirect for old localized slugs
- SiteSetting for approved business-configurable values

## 8. Audit and Async

### AuditEvent

Actor, capability/role context, action, target, timestamp, result, safe before/after summary and correlation ID. Audit is append-oriented and separate from application logs.

### OutboxEvent

Event type, aggregate identity/version, payload, occurred/processed timestamps, retry state and idempotency key.

### ImportBatch / ImportRow

Template version, uploader, file identity, preview/validation status, row result/errors and confirmation/audit timestamps.

## 9. Invariants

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
- Published records are archived, not hard-deleted.
