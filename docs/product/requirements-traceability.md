# Requirements Traceability

ตารางนี้เชื่อม Feature Requirement กับหน้าที่ผู้ใช้เห็น, แหล่งข้อมูล และหลักฐานทดสอบ เพื่อลดโอกาสที่ Agent ทำ UI ครบแต่ขาด Business Rule หรือทำ Backend แล้วไม่มี User Journey รองรับ

| Requirement | Primary surfaces | Primary source | Minimum acceptance evidence |
|---|---|---|---|
| FR-C01 Home | Public Home | ContentPage, Hot Property projection | Responsive Home, carousel rules, CTA and ownership overlay |
| FR-C02 About and Services | About, Services | ContentPage translations | TH/EN preview and publish gate |
| FR-C03 Portfolio / Case Study | Portfolio index/detail | CaseStudy | Navigable demo case study with localized metadata |
| FR-C04 Content Hub | Article/Area Guide index/detail | Article, AreaGuide | Curated content, related listing links, canonical/hreflang |
| FR-P01 Browse and Search | Search results | Typesense projection from Listing | URL-restorable filters, sort, pagination, no-result state |
| FR-P02 Type-aware Filters | Search filters | AttributeDefinition projection | Only approved filterable attributes appear and validate |
| FR-P03 Listing Card | Home/Search/Related | Public Listing projection | Price/transaction/location/status rendered consistently |
| FR-P04 Listing Detail | Listing detail | Property, Unit, Listing, AgentProfile | Gallery, facts, map, contact, metadata and closed state |
| FR-P05 Related Listings | Listing detail | Search projection | Closed/unavailable listing suggests valid alternatives |
| FR-P06 Compare | Compare | Public Listing projection | Comparable values align; missing/incompatible data is explicit |
| FR-P07 Favorites and Share | Cards/detail/favorites | Browser local storage + URL | Add/remove survives refresh; share URL restores destination |
| FR-P08 Location and Nearby Discovery | Search/cards/detail | GeographicArea, PointOfInterest, NearbyPlaceRelation | Typed POI filter, approximate label, inherited relation and privacy checks |
| FR-P09 Discovery Collections | Home/landing/search context | DiscoveryCollection + public search projection | Manual/dynamic preview, Published+Available enforcement and localized URL |
| FR-I01 Unified Inquiry | Contact modals/pages | Inquiry | Minimal fields, context, consent separation and success/error states |
| FR-I02 Inquiry Processing | Backoffice Inbox | Inquiry | Status limited to New/Contacted/Closed/Spam; no CRM fields |
| FR-I03 Direct Contact | Listing/contact CTA | SiteSetting, AgentProfile | LINE/Email/company fallback and no automatic conversation sync |
| FR-A01 Authentication and Accounts | Login, User/Role | InternalUser, Role, Capability, Session, IdentityToken | [Nest HTTP tests](../../apps/api/test/login.test.mjs) cover login and session guards. [Back Office HTTP smoke](../../scripts/smoke.mjs) covers sign-in, cookies, logout, account list permissions, status filtering, page size, account creation, deactivation/reactivation, invitation issuance, acceptance and cancellation and password reset through Next. [Invitation tests](../../apps/api/test/user-invitation.test.mjs) cover local delivery and single-use acceptance, including session-free acceptance, request throttling, authenticated issuance and cancellation, role scope, stale cancellation retries and Audit Events. [Password Reset tests](../../apps/api/test/user-password-reset.test.mjs) cover the uniform HTTP response to reset requests, 30-minute expiry, single use, session revocation and audit rollback. [User HTTP tests](../../apps/api/test/user-account-status.test.mjs) cover account creation, role scope, duplicate-email handling, transactional audit, list visibility, status filtering and pagination. Production link delivery requires its own evidence. |
| FR-A02 Property/Unit/Listing CRUD | Property list/editor | Domain aggregates | Draft-to-publish E2E, separate transaction listings, audit |
| FR-A03 Dynamic Property Schema | Property Schema/editor | PropertyType, AttributeDefinition/Value | [Property Type HTTP tests](../../apps/api/test/property-types.test.mjs) verify bilingual creation, partial updates, archive/retry/concurrency, role/capability checks, transactional audit/rollback, reserved keys and stable active pagination. [Back Office smoke](../../scripts/smoke.mjs) verifies create/list/edit/archive through Next, including origin/session checks, role denial, duplicate/immutable keys, retries, active totals and pagination redirects retaining success feedback. Chrome review covers edit/archive confirmation, cancellation, focus restoration, disabled pending controls and persistence at 360px/1440px. [Attribute Definition schema tests](../../apps/api/test/attribute-definition-schema.test.mjs) verify the approved data types, numbered snapshots retaining earlier metadata, options/applicability, safe defaults, timestamps, constraints, reserved deprecated keys and rollback. [Attribute Definition HTTP tests](../../apps/api/test/attribute-definitions.test.mjs) verify typed creation, live authorization, reserved keys, validation, active applicability, concurrent duplicate/archive behavior, transactional audit/rollback and latest-snapshot pagination. Next list/details use the generated client and are covered by smoke for empty/denied/invalid-query states, protected loading, pagination and language redirect; Chrome verifies expandable rows and keyboard use at 360px/1440px. Next create editor, definition lifecycle updates and Attribute Value remain in Phase 2. |
| FR-A04 Drive Media | Property editor/import status | MediaSource, MediaAsset | Import job, error state, managed public URL and alt text |
| FR-A05 Hot Property | Hot Property/Home | Listing hot configuration | Order/schedule plus automatic removal when invalid |
| FR-A06 CSV Import/Export | CSV import | ImportBatch, ImportRow | Versioned template, preview, per-cell errors, confirm and audit |
| FR-A07 Inquiry Inbox | Backoffice Inbox | Inquiry | Least-privilege list/detail/status and no assignment pipeline |
| FR-A08 Corporate CMS | Content editors/public pages | Content entities | TH/EN preview/publish and governed SEO controls |
| FR-A09 Geographic Area and POI | Location/POI manager/property editor | GeographicArea, POI, TransitLine, NearbyPlaceRelation | Stable identity, source/verification, recalculate/review and audited override |
| FR-A10 Discovery Collections | Collection manager/Home/search | DiscoveryCollection | Rule validation, result preview, placement/schedule and publish gate |
| I18N | Every public route/editor | Translation records | Locale switch, localized slug, fallback prohibition at publish |
| SEO | Public pages | Server metadata + governed content | Canonical, hreflang, robots, sitemap, schema and CWV checks |
| Security/Audit | All privileged flows | Capability policy, AuditEvent | [Audit Events HTTP tests](../../apps/api/test/audit-events.test.mjs) verify capability and role scope, display-name projection, omitted email addresses, pagination and read attribution. [Account HTTP tests](../../apps/api/test/user-account-status.test.mjs) cover role changes, session and account-link revocation, retained denials, retries, rollback and historical event visibility. [Back Office smoke](../../scripts/smoke.mjs) verifies sign-in, visible names and the absence of account IDs in the audit table, plus role changes via the Next BFF, including origin, session, role scope and fresh invitation eligibility. |

## Gate Rule

ทุก Requirement ที่อยู่ใน Release ต้องมีลิงก์จากงาน Implementation ไปยัง Requirement ID และมี Acceptance Evidence อย่างน้อยหนึ่งรายการ Prototype ใช้ยืนยัน Flow และ Content Ownership แต่ไม่แทน Automated Test ของ Production
