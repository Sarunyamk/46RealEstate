# 46 Real Estate — Shared and Reusable Catalog

Catalog นี้บอก Public Reuse Contract ที่ Agent ต้องตรวจสอบก่อนสร้าง component, function, schema, type หรือ test helper ใหม่ ไม่ใช่รายการทุกไฟล์และไม่ใช่เหตุผลให้ย้าย Code ไป Folder กลาง

## Current State

Phase 0 มี reusable platform contracts ตามตารางด้านล่าง ส่วน `prototype/` และ `guide/` ใช้สำหรับทบทวน

## Planned Shared Packages

| Package | Status | Owns | Must not contain |
| --- | --- | --- | --- |
| `packages/ui` | Active | shadcn/ui Base UI and static Semantic Tokens | Listing/Property/Inquiry business rules, API DTOs |
| `packages/api-client` | Active | Generated TypeScript client/types from Nest OpenAPI | Hand-written request/response types, business rules |
| `packages/config` | Active | Shared strict TypeScript baseline | Runtime secrets, business configuration |
| `packages/event-contracts` | Create later when API producer + Worker consumer exist | Versioned integration-event schemas only | Domain entities, repositories, provider clients |
| `packages/testkit` | Create only after two real consumers | Stable builders/contract suites | Giant mutable fixture, production helpers |

## Reusable Catalog

เพิ่ม Row เมื่อ Public API มี Code จริง, test/evidence และอย่างน้อยสอง real consumers หรือเป็น approved platform contract

| Name | Path | Kind | Runtime | Owner | Consumers | Contract / Suitable use | Do not use for |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Property Catalog HTTP contract | [Catalog schemas](./apps/api/src/modules/property-catalog/schemas/property-catalog.schema.ts), [Project schemas](./apps/api/src/modules/property-catalog/schemas/project.schema.ts), [Building schemas](./apps/api/src/modules/property-catalog/schemas/building.schema.ts), [generated SDK](./packages/api-client/src/generated/sdk.gen.ts) | Generated HTTP contract | Nest / Next Server | Property Catalog | Nest Property/Project/Building create/list, Property type choices and Building Project choices; Next Property/Project list/create, server reads and BFF | Generated operations preserve exact area strings, server codes/creator identity/current creator name/timestamps and bounded reference projections. Project and Building require both names. Building Project summaries retain names/code/archive state; new assignments require an active Project. Use Catalog permission rather than Schema permission; Project UI consumes the accepted Nest contract; Building UI follows Nest acceptance | Public listings, user-supplied codes or copying DTOs into Next |
| Catalog POST BFF boundary | [catalog-mutation.ts](./apps/web/src/server/property-catalog/catalog-mutation.ts) | Server helper | Next Server | Property Catalog | Property and Project create BFF handlers | Check same origin/session and bounded JSON (4096 bytes), invoke an operation-specific generated adapter, preserve its approved status allowlist and return empty no-store responses; map unexpected outcomes to 503. No automatic retry | Payload business validation, Nest authorization or unrelated mutation workflows |
| Catalog context HTTP fields | [catalog-context.schema.ts](./apps/api/src/modules/property-catalog/schemas/catalog-context.schema.ts) | Module-owned schema shapes | Nest | Property Catalog | Project and Building HTTP schemas | Share required trimmed bilingual name bounds and response attribution/timestamp shapes; entity identity/reference policy stays in each owning schema and service. Next consumes generated HTTP types | Global domain schema dump, Prisma types or client-side authority |
| Catalog code generation and collision bound | [random-catalog-code.ts](./apps/api/src/modules/property-catalog/random-catalog-code.ts), [Catalog service](./apps/api/src/modules/property-catalog/property-catalog.service.ts) | Module-owned adapter helper/application policy | Nest | Property Catalog | PropertyCodeGenerator/ProjectCodeGenerator/BuildingCodeGenerator and their create workflows | Share the agreed alphabet/length using crypto randomInt with explicit PR/PJ/BL prefixes. Each generator has its own port; the service retries only duplicate-code outcomes up to the shared bound. DB uniqueness remains authoritative; exhausted attempts return unavailable without another write | Global random-ID utilities, authorization or idempotent POST guarantees |
| Manager Property Schema grant HTTP contract | [generated client](./packages/api-client/src/generated/sdk.gen.ts), [Nest schemas](./apps/api/src/modules/user/schemas/property-schema-grant.schema.ts) | Approved HTTP contract | Nest / Next Server | UserModule | Nest endpoints and Next account-grant BFF/dialog | Generated read/change operations expose fixed Manager/property.schema.manage scope, DENY/DEFAULT, expected override and timestamps; list eligibility comes from Nest | Arbitrary capability editing, client-side permission decisions or exposing session/database records |
| MutationNotice | [mutation-notice.tsx](./packages/ui/src/components/shared/mutation-notice.tsx) | Project UI component | Next Client | UI | Property Schema lifecycle notices and Property/Project Catalog creation | Import `@46/ui/mutation-notice`; announce and focus URL-driven success. Existing PropertySchemaMutationNotice is a compatibility re-export; the owning flow must confirm success | Mutation execution, server authorization or business-specific messages |
| AttributeDefinitionForm | [attribute-definition-form.tsx](./apps/web/src/features/property-schema/forms/attribute-definition-form.tsx) | Feature component | Next Client | Property Schema | Create screen and edit dialog | RHF/Zod fields shared across six types; initial record freezes identity/type and captures values with expectedVersion. Optional save/cancel/busy callbacks compose editing | Cross-feature forms or server-side eligibility |
| Attribute Definition view/request mapping | [initial values](./apps/web/src/features/property-schema/forms/attribute-definition-initial-values.ts), [request mapping](./apps/web/src/features/property-schema/forms/attribute-definition-request.ts) | Feature mappers | Next | Property Schema | Shared create/edit form | Derive requests from generated contracts; edits preserve unchanged stored option order and omitted numeric integer flags to avoid unnecessary revisions | API DTO duplication or domain validation |
| Attribute Definition persistence projection | [attribute-definition.projection.ts](./apps/api/src/modules/property-schema/persistence/attribute-definition.projection.ts) | Persistence-only projection/mapper | Nest | Property Schema | Definition list and locked revision read | Keep selected fields and the owned HTTP record mapping consistent, deriving assigned type IDs/names/archive flags from one relation; Prisma types stay inside persistence | Application business policy or Next imports |
| Attribute input field | [attribute-input-field.tsx](./apps/web/src/features/property-schema/forms/attribute-input-field.tsx) | Feature component | Next Client | Property Schema | General metadata, validation controls and option rows | RHF context with typed string field paths, shadcn Input/Textarea and accessible label/hint/error | Global form abstraction or server validation |
| Attribute checkbox field | [attribute-checkbox-field.tsx](./apps/web/src/features/property-schema/forms/attribute-checkbox-field.tsx) | Feature component | Next Client | Property Schema | Required/public/discovery settings and type-specific Boolean configuration | RHF Controller and shadcn Checkbox composed as a native button for sibling labels; horizontal Field and disabled state | Permission enforcement or unrelated checkbox policies |
| Property Type picker projection | [property-type-choice.schema.ts](./apps/web/src/features/property-schema/forms/property-type-choice.schema.ts) | Private view schema/type | Next Server/Client | Property Schema | Schema create/edit screens and Catalog create/type-choice BFF | Derive id/nameTh/nameEn and page totals from generated HTTP types; strip other response fields and preserve selected names across pages, including original archived assignments when editing. Catalog reuses this view shape with its own permission-scoped endpoint | Replacing Nest HTTP DTOs or displaying UUIDs as names |
| Checkbox and Textarea | [Checkbox](./packages/ui/src/components/shadcn/checkbox.tsx), [Textarea](./packages/ui/src/components/shadcn/textarea.tsx) | shadcn Base UI components | Client | UI | Attribute settings/options/applicability and bilingual help | Installed with pinned shadcn CLI; import from individual `@46/ui` exports. Checkbox sibling labels use `nativeButton` with button render; feature owns registration | Business rules or provider-specific forms |
| TableSkeleton | [table-skeleton.tsx](./packages/ui/src/components/shared/table-skeleton.tsx) | Project UI component | UI | UI | Property Type, Attribute Definition and Property/Project Catalog loading | Compose shadcn Skeleton rows/columns; provide the accessible loading status and authentication boundary in the screen | Business data, permissions or pretending data has loaded |
| Property Schema date presentation | [formatPropertySchemaDate](./apps/web/src/features/property-schema/property-schema-presentation.ts) | Feature formatter | Next | Property Schema | Property Type and Attribute Definition tables | Format ISO timestamps using the Back Office locale and Asia/Bangkok | Date-only business values or server persistence |
| Property Schema HTTP fields | [property-schema-fields.schema.ts](./apps/api/src/modules/property-schema/schemas/property-schema-fields.schema.ts) | Zod schemas | Nest | Property Schema | Property Type and Attribute Definition HTTP schemas | Module-owned canonical keys, bilingual label bounds and bounded pagination; operation-specific policy remains in each schema/service | Global schema dump or Prisma types in Next |
| Property Schema OpenAPI access | [ApiPropertySchemaAccess](./apps/api/src/modules/property-schema/openapi/property-schema.openapi.ts) | Decorator composition | Nest | Property Schema | Property Type and Attribute Definition endpoints | Reuse the session security scheme, tags and standard problem responses; runtime guards and authorization remain required | Enforcing authorization through documentation |
| Strict TypeScript base | [typescript.json](./packages/config/typescript.json) | Config | Build | Config | API, Web, UI, API Client | Extend this per package and choose the owner-specific module mode there | Runtime environment values |
| AppConfigService | [app-config.service.ts](./apps/api/src/platform/config/app-config.service.ts) | Config provider | Nest | API | Startup and PrismaService | Read typed, validated HTTP settings or database URL | Next.js config or exposing secrets in HTTP responses |
| PrismaModule | [prisma.module.ts](./apps/api/src/platform/database/prisma.module.ts) | Database provider | Nest | API | HealthRepository, AuthRepository, UserRepository | Register once in AppModule and inject PrismaService in persistence adapters | Controllers, application/domain logic or Next.js |
| PasswordHasherModule | [password-hasher.module.ts](./apps/api/src/platform/password-hasher/password-hasher.module.ts) | Provider and interface | Nest | API | AuthService, UserService | Import the module and inject `PASSWORD_HASHER` for password hashing and verification | Invitation or session token digestion |
| Back Office capability decision | [UserService](./apps/api/src/modules/user/user.service.ts) | Application service | Nest | UserModule | User capability queries, Property Schema/AuditService and Property Catalog transaction policy | Pass a user ID resolved from the server session to `hasCapability(userId, capabilityKey)` or `roleWithCapability(userId, capabilityKey)`. Transaction-local owned read models may call the pure `roleFromCapabilityContext` with authoritative server facts; never use client-supplied context. This keeps ALLOW/DENY policy shared without acquiring another database connection under row locks. Resource role/scope checks remain with the owning use case | Session validation or resource authorization |
| Back Office session context | [SessionGuard](./apps/api/src/modules/auth/guards/session.guard.ts), [CurrentSession](./apps/api/src/modules/auth/decorators/session.decorator.ts) | Guard and parameter decorator | Nest HTTP | AuthModule | AuthController, UserController | Import AuthModule and apply SessionGuard before reading the authenticated context with `@CurrentSession()`. Use its server-resolved user ID when calling an application service | HTTP response payloads or authorization decisions |
| JSON request media type | [JsonBodyGuard](./apps/api/src/modules/auth/guards/json-body.guard.ts) | Guard | Nest HTTP | AuthModule | AuthController, UserController | Use on JSON body routes that import AuthModule. Validate payload fields with the route schema | Routes without a request body |
| CredentialField | [credential-field.tsx](./apps/web/src/features/identity/forms/credential-field.tsx) | Feature component | Next Client | Identity | Back Office sign-in, reset request, password-link and account creation forms | Pass RHF registration, label, autocomplete, optional hint and field error for a name, email or password input | Password policy or form submission |
| Back Office role field and validation | [AccountRoleField](./apps/web/src/features/identity/forms/account-role-field.tsx), [accountRoleSelection](./apps/web/src/features/identity/forms/account-role-selection.schema.ts) | Field and Zod schema | Next Client | Identity | Account creation and role-change confirmation | Pass the authorized role choices from Nest to the field and schema. Reuse role labels, React Hook Form registration and accessible errors | Deciding which roles an actor can assign |
| useAuthAction | [use-auth-action.ts](./apps/web/src/features/identity/hooks/use-auth-action.ts) | Feature hook | Next Client | Identity | Back Office sign-in, password links, reset request, account creation, Property Type create/edit/archive and Attribute Definition create/edit/deprecate and Property/Project Catalog create | Submit a same-origin JSON flow with pending state and a success destination. Defaults to POST; supply RequestInit.method for PATCH, feature-specific error mappings and success status (including 200 for snapshot revision) as needed; clearError resets prior failures when a confirmation opens again. A synchronous in-flight guard prevents duplicate requests; string destinations stay latched until navigation, callback destinations unlock after completion | Account eligibility or server authorization |
| PropertyTypeForm | [property-type-form.tsx](./apps/web/src/features/property-schema/forms/property-type-form.tsx) | Feature component | Next Client | Property Schema | Property Type create screen and edit dialog | RHF/Zod fields shared by create/edit; initial record makes the key read-only and sends only changed values through PATCH. Optional save/cancel/busy callbacks compose the dialog | Attribute Definition or Property forms with different rules |
| PasswordLinkForm | [password-link-form.tsx](./apps/web/src/features/identity/forms/password-link-form.tsx) | Feature component | Next Client | Identity | Invitation acceptance and reset password pages | Use `PasswordLinkScreen` for the route and shared form. The form submits the URL fragment token with the new password | Token validity or server password policy |
| Keyed request limiter | [keyed-request-limit.ts](./apps/api/src/platform/http/keyed-request-limit.ts) | HTTP utility | Nest | API | Sign-in, invitation acceptance, password reset request and redemption | Instantiate per operation with that operation's limits. Keys are stored as digests | Authorization or cross-instance throttling |
| Correlation ID | [correlation-id.decorator.ts](./apps/api/src/platform/http/correlation-id.decorator.ts) | Parameter decorator | Nest HTTP | API | Account status and invitation acceptance | Read the correlation ID already assigned by HTTP middleware | Client-provided IDs |
| Internal email input | [internal-email.schema.ts](./apps/api/src/platform/identity/internal-email.schema.ts) | Input schema | Nest | Identity | Account creation and password reset request | Trim and validate the address at the HTTP boundary. Normalize for lookup and storage using `normalizeInternalEmail` | Account ownership or permission |
| Back Office BFF request handling | [bff.ts](./apps/web/src/server/auth/bff.ts) | HTTP helpers | Next server | Identity | Authentication, account status and invitation routes | Check the same origin, read a bounded JSON object when required and return private responses | Business validation or Nest authorization |
| Back Office account settings mutations | [account-settings-handler.ts](./apps/web/src/server/users/account-settings-handler.ts) | BFF handlers | Next Server | Identity | Account status/role PATCH and Property Schema grant PUT routes | Bind each route to its generated Nest operation. Reuse same-origin, session cookie, bounded body and private response handling | Business validation or permission rules |
| Internal User email normalization | [internal-email.ts](./apps/api/src/platform/identity/internal-email.ts) | Normalization and length limit | Nest | API | AuthService, AuthLoginLimit, UserService | Use the same canonical email in login, throttling and reset lookup | Public contact data or passwords |
| OpenAPI schema conversion | [openapi-schema.ts](./apps/api/src/platform/openapi/openapi-schema.ts) | Schema conversion and response metadata | Nest | API | Auth and Health contracts | Convert Zod input/output and reuse Problem Details content in Swagger | Runtime validation or Next.js forms |
| OpenAPI client | [generated index](./packages/api-client/src/generated/index.ts) | Contract | Next server | Nest API | Next Health, Auth and Back Office user adapters, Audit Events contract | Import from `@46/api-client` and regenerate with `pnpm contract:generate`. Paginated Back Office lists return `totalPages` for the caller's authorized scope | Business validation and client-side requests to Nest |
| Button | [button.tsx](./packages/ui/src/components/shadcn/button.tsx) | Component | Client | UI | Foundation connection check, Back Office authentication, account status and PaginationLink | Import from `@46/ui/button` and choose a semantic variant | Plain text links |
| Input | [input.tsx](./packages/ui/src/components/shadcn/input.tsx) | Component | Client | UI | Back Office email and password inputs | Import from `@46/ui/input` for Base UI input with semantic tokens | Feature validation rules |
| Field and label | [Field](./packages/ui/src/components/shadcn/field.tsx), [FieldLabel](./packages/ui/src/components/shadcn/field-label.tsx), [Label](./packages/ui/src/components/shadcn/label.tsx) | Components | UI | UI | Back Office sign-in form | Import from `@46/ui/field`, `@46/ui/field-label` and `@46/ui/label`. Pair `htmlFor` with the input ID | Form registration and submission |
| FieldError | [field-error.tsx](./packages/ui/src/components/shadcn/field-error.tsx) | Component | Client | UI | Back Office sign-in and sign-out | Import from `@46/ui/field-error` to render accessible form errors | Status-code mapping |
| Table primitives | [Table](./packages/ui/src/components/shadcn/table.tsx), [TableHead](./packages/ui/src/components/shadcn/table-head.tsx) | shadcn/ui components | Server | UI | Back Office account and audit lists | Import Table, TableHeader, TableBody, TableRow, TableHead and TableCell from their individual `@46/ui` exports. Pass `scrollLabel` for a keyboard-focusable horizontal scroll region | Data loading, filtering or pagination |
| Alert Dialog | [AlertDialog](./packages/ui/src/components/shadcn/alert-dialog.tsx), [AlertDialogContent](./packages/ui/src/components/shadcn/alert-dialog-content.tsx) | shadcn/ui Base UI components | Client | UI | Back Office account actions and Property Type edit/archive | Compose trigger, title, description and cancel with a feature-owned confirmation button. Keep pending and mutation feedback owned by the feature | Business permission or HTTP requests |
| Account action confirmation | [AccountActionDialog](./apps/web/src/features/identity/components/account-action-dialog.tsx), [AccountActionFeedback](./apps/web/src/features/identity/components/account-action-feedback.tsx) | Feature components | Next Client | Identity | Account status, role changes, invitation issuance/cancellation, Manager Property Schema grant, and feedback after account creation | Pass the same-origin request and localized messages. Use confirmation fields and a null request until there is a valid selection. Refresh the list and announce successful actions. Supply initial feedback when returning from the create page. Optional confirm text separates trigger/action labels; onConflict reloads feature-owned stale data before a new selection. Feedback reserves space and shows a Thai idle hint to prevent table shifts | Eligibility or authorization |
| Pagination and Native Select | [Pagination](./packages/ui/src/components/shadcn/pagination.tsx), [PaginationLink](./packages/ui/src/components/shadcn/pagination-link.tsx), [NativeSelect](./packages/ui/src/components/shadcn/native-select.tsx) | shadcn/ui components | UI | UI | TablePagination | Use the table composition below for standard table pagination | Page size policy or URL construction |
| TablePagination | [table-pagination.tsx](./packages/ui/src/components/shared/table-pagination.tsx) | Project-owned UI composition | Client | UI | BackOfficeTablePagination | Pass labels, size options, a size callback and previous/next links. Set `numberedPages` for clickable page numbers and provide `pageSummary` for the line below. The component centers the controls and collapses distant pages | API requests and query-state policy |
| Back Office table pagination | [BackOfficeTablePagination](./apps/web/src/features/identity/components/back-office-table-pagination.tsx), [page query](./apps/web/src/features/identity/back-office-table-query.ts) | Component and URL schema | Next | Identity | Back Office account and audit lists | Use an authorized `totalPages` and a list path with any active filters. Use the shared query fields to parse page and page size | Reader permission or server-side resource scope |
| Back Office private list | [readBackOfficeList](./apps/web/src/server/api/read-back-office-list.ts) | Server helper | Next | Identity | Account, Audit Events, Property Type, Attribute Definition and Property/Project Catalog API adapters | Supply an authenticated generated-client request. The helper reads the server session cookie and maps status for the screen | Business authorization or Client Components |
| Back Office authenticated layout | [BackOfficeAuthenticatedLayout](./apps/web/src/features/identity/components/back-office-authenticated-layout.tsx) | Layout component | Next Server | Identity | Account and Audit Events routes | Check the session before protected loading UI can stream | Capability or resource checks |
| Skeleton | [skeleton.tsx](./packages/ui/src/components/shadcn/skeleton.tsx) | shadcn/ui component | UI | UI | Back Office account and audit loading | Import from `@46/ui/skeleton` for layout-matching placeholders. Pair visible shapes with accessible loading text | Business validation and pending mutations |
| Static color tokens | [tokens.css](./packages/ui/src/styles/tokens.css) | Styles | CSS | UI | Public layout, Back Office workspace and dialogs | Use semantic utility classes. Back Office surfaces and portal content use the fixed `back-office-surface` scope from the Project Guide design | Business status decisions or user-selectable themes |
| Locale configuration and Public message loader | [locales.ts](./apps/web/src/i18n/locales.ts), [get-messages.ts](./apps/web/src/i18n/get-messages.ts) | Web platform | Server | Web | Default redirect, localized layout, Home | Validate Public route locales and load Public UI copy. Use `backOfficeLocale` for Thai staff routes | Translated content from the API |

## Candidate UI Catalog — Add Only When Installed

รายการนี้เป็น planning checklist ไม่ใช่ Code ที่มีแล้ว:

- Textarea, Select, Checkbox, Radio Group, Switch
- FieldDescription
- Dialog, Alert Dialog, Drawer/Sheet, Popover, Tooltip
- Tabs, Accordion, Dropdown Menu, Command/Combobox
- Card, Badge, Skeleton, Separator
- Table primitives, Pagination, Empty State, Error State
- Toast/Sonner adapter

`ListingCard`, `PropertySearchForm`, `PublishListingDialog`, `AgentCard` และ `InquiryForm` เป็น Feature-owned components ไม่เข้าที่นี่โดยอัตโนมัติ

## What Qualifies as Shared

ต้องครบทุกข้อ:

1. มี semantics เดียวกัน ไม่ใช่เพียงหน้าตาหรือ syntax คล้าย
2. มี owner และ public API ชัด
3. มี real consumers อย่างน้อยสองแห่ง หรือเป็น generated/platform contract ที่อนุมัติ
4. Consumer ไม่ต้องรู้ provider/framework detail ที่ถูกห่อ
5. มี test/story/contract evidence ตามชนิด
6. การย้ายเข้า shared ลด business knowledge duplication โดยไม่ทำให้ coupling กว้างขึ้น

## Placement Rules

- ใช้ภายใน Feature เดียว → อยู่ Feature นั้น
- ใช้หลายส่วนใน App เดียว → อยู่ App-owned shared area ที่ตั้งชื่อเฉพาะ capability
- UI primitive ข้าม App → `packages/ui`
- HTTP type/client → Generate จาก OpenAPI ไป `packages/api-client`
- Domain type/policy → อยู่ Nest Module owner; ห้ามแชร์เข้า Next
- Form Zod schema → อยู่ใกล้ Form/Feature; ไม่สร้าง global schema dump
- Provider adapter → อยู่ Infrastructure ของ owner; แชร์เฉพาะ owned Port contract เมื่อมีเหตุผล
- Pure conversion ที่มี domain meaning → อยู่ Module owner ไม่ใช่ `utils`

## Before Creating Something New

1. ค้นชื่อและ semantics ในไฟล์นี้
2. ใช้ `rg` ค้น existing component/function/schema/type
3. ตรวจ owner จาก `module-boundaries.md`
4. ถ้ามีของเดิม ให้ reuse/extend เมื่อ contract ตรงจริง
5. ถ้าคล้ายแต่ semantics ต่าง ให้เก็บแยกและบันทึกเหตุผลสั้น ๆ ใน review
6. ถ้าสร้าง Public Reuse Contract ใหม่ ให้อัปเดต Catalog พร้อม path/consumers/test

## Prohibited Patterns

- `src/utils`, `src/helpers`, `src/common` แบบ catch-all
- `packages/types` หรือ `packages/schemas` ที่รวมทุก Domain
- Generic Base Repository/CRUD Service
- Shared component ที่ import API DTO/Prisma type โดยตรง
- Copy shadcn component หลายตำแหน่งแทนการมี owner ใน `packages/ui`
- Catalog entry ที่ไม่มี Code จริงหรือ path ไม่อยู่แล้ว

## Maintenance

- ผู้แก้ Public API ต้องอัปเดต Catalog ใน change เดียวกัน
- เมื่อย้าย/ลบ/เลิกใช้ ให้แก้ Row ทันที
- CI ใน Phase 0+ ควรตรวจ path ของ Catalog และ forbidden import/palette patterns เท่าที่ automate ได้
- Catalog ไม่แทน Storybook, generated API docs, TypeScript exports หรือ tests; มันเป็นแผนที่ให้ Agent หา Source of Truth
