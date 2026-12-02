# 46 Real Estate — Shared and Reusable Catalog

Catalog นี้บอก Public Reuse Contract ที่ Agent ต้องตรวจสอบก่อนสร้าง component, function, schema, type หรือ test helper ใหม่ ไม่ใช่รายการทุกไฟล์และไม่ใช่เหตุผลให้ย้าย Code ไป Folder กลาง

## Current State

ยังไม่มี Production source code ที่อนุญาตให้ reuse ข้าม App/Feature ได้ `prototype/` และ `guide/` เป็น artifacts สำหรับทบทวน ไม่ใช่ Production component source

## Planned Shared Packages

| Package | Status | Owns | Must not contain |
| --- | --- | --- | --- |
| `packages/ui` | Phase 0 pending | shadcn/ui source, Base UI adapters, Theme Provider, Semantic Tokens, accessible UI primitives | Listing/Property/Inquiry business rules, API DTOs |
| `packages/api-client` | Phase 0 pending | Generated TypeScript client/types from Nest OpenAPI | Hand-written request/response types, business rules |
| `packages/config` | Phase 0 pending | TypeScript/lint/test/build configurations with real consumers | Runtime secrets, business configuration |
| `packages/event-contracts` | Create later when API producer + Worker consumer exist | Versioned integration-event schemas only | Domain entities, repositories, provider clients |
| `packages/testkit` | Create only after two real consumers | Stable builders/contract suites | Giant mutable fixture, production helpers |

## Reusable Catalog

เพิ่ม Row เมื่อ Public API มี Code จริง, test/evidence และอย่างน้อยสอง real consumers หรือเป็น approved platform contract

| Name | Path | Kind | Runtime | Owner | Consumers | Contract / Suitable use | Do not use for |
| --- | --- | --- | --- | --- | --- | --- | --- |
| _None yet_ | — | — | — | — | — | Production implementation not authorized | — |

## Candidate UI Catalog — Add Only When Installed

รายการนี้เป็น planning checklist ไม่ใช่ Code ที่มีแล้ว:

- Theme Provider and semantic tokens
- Button, Input, Textarea, Select, Checkbox, Radio Group, Switch
- Field, Label, Description, Error Message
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
