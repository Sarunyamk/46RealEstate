# Roles and Permissions

## Public Actors

| Actor | Account | Capabilities |
| --- | --- | --- |
| Property Seeker | No | Browse, search, filter, compare, favorite locally, view map, call, Email, LINE, submit Inquiry |
| Property Owner | No | View company/services and submit short Property Submission Inquiry |
| External Agent | No | Browse listings and submit Partner/Co-broker Inquiry |
| Content Reader | No | Read Portfolio, Case Study, Article and Area Guide |

Public actors cannot create, edit or publish Property/Listing records.

## Back Office Roles

| Capability | Superadmin | Admin | Manager / Back Office | Agent |
| --- | :---: | :---: | :---: | :---: |
| View published property data | Yes | Yes | Yes | Yes |
| View private property data | Yes | Yes | Yes | Assigned listings only |
| Create/edit Property and Unit | Yes | Yes | Yes | No |
| Create/edit Listing | Yes | Yes | Yes | No |
| Publish/unpublish/archive Listing | Yes | Yes | Yes | No |
| Change price/status | Yes | Yes | Yes | No |
| Manage Hot Property | Yes | Yes | Yes | No |
| Assign Responsible Agent | Yes | Yes | Yes | No |
| Manage corporate/content/SEO pages | Yes | Yes | Optional capability | No |
| Manage Property Type templates | Yes | Yes | Yes | No |
| Manage Dynamic Attribute Definitions | Yes | Yes | Yes | No |
| Manage Geographic Area/POI/Transit master | Yes | Yes | Yes | No |
| Review/recalculate Nearby Place Relations | Yes | Yes | Yes | No |
| Manage Discovery Collections | Yes | Yes | Yes | No |
| Import/export CSV | Yes | Yes | Yes | No |
| View lightweight Inquiry Inbox | Yes | Yes | Yes | No by default |
| Manage ordinary users and roles | Yes | Yes | No | No |
| Create ordinary Back Office accounts | Admin, Manager, Agent | Manager, Agent | No | No |
| View Back Office account list | All roles | Manager, Agent | No | No |
| Deactivate/reactivate accounts | Admin, Manager, Agent | Manager, Agent | No | No |
| Change role of an existing account | Between Admin, Manager and Agent | Between Manager and Agent | No | No |
| Issue invitations to ordinary accounts | Admin, Manager, Agent | Manager, Agent | No | No |
| Cancel invitations to ordinary accounts | Admin, Manager, Agent | Manager, Agent | No | No |
| Create or grant Superadmin | Existing Superadmin only | No | No | No |
| Manage technical integrations/system secrets | Yes | No | No | No |
| View Audit Events | Yes | Yes, business scope | Limited own scope | No by default |

## Permission Rules

- Roles define default capability bundles. For an active Internal User, an explicit User Grant (`ALLOW` or `DENY`) overrides the role default. Without a grant, the role must include the capability for access to be allowed. Resource-specific rules still apply.
- Manager includes the business-schema capability by default so staff can add Property Types and Dynamic Attribute Definitions without database/schema changes; Admin may revoke that capability for an individual user.
- Admin cannot edit, disable or promote a Superadmin.
- Agent is read-only and cannot create, edit, delete or publish a Listing.
- Listing Assignee may be displayed publicly but does not gain edit rights from assignment.
- Listing Creator is immutable audit attribution; reassignment does not rewrite it.
- Every role/user-status/permission change creates an Audit Event.
- Sensitive data access is least-privilege and audited.
- There is no Agent commission, sales performance or revenue permission in MVP.

## Property Catalog Authorization

Property Catalog intake/list/Property Type choices use `property.catalog.manage`, with default bundles for Superadmin/Admin/Manager. Agent and other roles cannot access these private Catalog endpoints even with an explicit ALLOW. This is separate from `property.schema.manage`: denying schema management does not remove the ability to select an existing active type and create a draft Property. The existing Manager schema-grant editor does not edit Catalog permissions.

## Property Schema User Grant

ตาม `GRANT-Q01: A` และ `GRANT-Q02: A` Admin/Superadmin ที่มี `user.grant.manage` จัดการ override ของ `property.schema.manage` ได้เฉพาะบัญชี Manager โดยระงับด้วย DENY หรือคืน role default ด้วยการลบ override ไม่สร้าง ALLOW ผ่าน workflow นี้ ไม่เปลี่ยนบทบาท/สถานะบัญชี และไม่ยกเลิก session/invitation/reset links สิทธิ์ปัจจุบันถูกตรวจใหม่ที่ Nest ทุกคำขอ รวมการเขียน Property Schema ที่ต้อง serialize กับการเปลี่ยน grant การเปลี่ยนจริงและ Audit Event ต้อง commit พร้อมกัน; no-op ไม่เพิ่ม Audit หรือต่อ timestamp กฎ ALLOW ที่มีอยู่เดิมยังใช้กับ authorization ตามปกติ แต่ทำได้เฉพาะลบหรือแทนด้วย DENY ผ่าน workflow นี้

## Internal User Lifecycle

- Send invitation and password reset links to the Internal User by email. Use a local delivery adapter in development. The production delivery provider is selected separately.
- An invitation link expires after 24 hours. A password reset link expires after 30 minutes. Each link is single-use.
- Creating a Back Office account requires `user.account.create` and a role within the actor's scope. It saves the display name, work email and role in `INVITED` status and records an Audit Event. An authorized user issues the invitation separately when ready.
- An Internal User in `INVITED` status can have one usable invitation at a time. A request while that invitation is valid reports that it has already been issued. A new invitation can be issued after expiry.
- Issuing an invitation requires an active session, the `user.invitation.issue` capability and a target role within the issuer's scope. Every successful issuance records an Audit Event.
- Cancelling an invitation requires an active session, the `user.invitation.cancel` capability and a target role within the actor's scope. It revokes the specified link and records an Audit Event. The Internal User stays `INVITED` and an authorized user can issue a fresh invitation for the same account.
- The Back Office account list requires read capability and includes invited accounts in the same list as active and disabled accounts. Staff can filter by status.
- The account holder chooses the password after opening the link. New Back Office passwords require at least 15 characters, including on reset.
- Deactivation changes an `ACTIVE` account to `DISABLED` and revokes its sessions and outstanding password reset links in the same transaction as the Audit Event.
- Reactivation changes a previously active `DISABLED` account to `ACTIVE`. The user signs in again with their existing password.
- Account status changes require the account-status capability and the actor and target roles listed above. A Superadmin account is protected from this workflow. Invitation cancellation is a separate operation for `INVITED` accounts.
- Changing an existing account role requires `user.role.manage`. The current and proposed roles must both match the actor's scope. The operation applies in every account status and preserves that status. A changed role revokes existing sessions and usable invitation and reset links, removes explicit `ALLOW` grants, keeps `DENY` grants and records the previous and new roles in an Audit Event. An account still in `INVITED` can receive a new invitation from the existing invitation workflow.

## Audit Event Visibility

- Reading Internal User Audit Events requires an active session and the `audit.events.read` capability. Superadmin can review all Internal User events, including password resets.
- Admin can review account creation, invitation issuance and cancellation, deactivation and reactivation, and changes between Manager and Agent roles for accounts currently within that scope. Events involving the account as an Admin or Superadmin stay restricted even after a change to a staff role.
- Manager can review their own events from actions taken as Manager, except password-reset events. Agent has no access.

## Resource Lifecycle

- Published Property/Listing cannot be hard-deleted; use Archive.
- Superadmin may permanently delete never-published Draft/Test data only when no Inquiry or Audit dependency exists.
- Closed Listings remain accessible at their original URL, are removed from search results and public sitemap, and use `noindex, follow`.
