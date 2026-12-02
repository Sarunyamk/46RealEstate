# Full HTML Prototype — Product Review

> Review date: 2026-12-02  
> Final Product Owner result: **Approved as sufficient for pre-production planning** · `PROTO-R01: A` · 2026-12-02
> Artifact reviewed: [`../../prototype/`](../../prototype/)  
> Canonical scope: [`prototype-brief.md`](./prototype-brief.md), [`../product/requirements-traceability.md`](../product/requirements-traceability.md)

## Review Scope and Evidence

- เปิด Prototype ผ่าน local HTTP server และตรวจทุก route ที่ประกาศไว้ 20 หน้า: Public 9 หน้า และ Back Office 11 หน้า
- ตรวจ Desktop ที่ `1440 × 1100` ทุก route
- ตรวจ Mobile ที่ `390 × 844` สำหรับ Home, Search, Listing Detail, Compare, Property List และ Property Editor
- ตรวจ route/action/state จาก `app.js`, `views-public.js`, `views-admin.js`, `ui.js` และ responsive rules ใน `styles.css`
- เทียบกับ Prototype Brief, Content Control Matrix และ Requirements Traceability
- รอบนี้เป็น Review เท่านั้น ไม่มีการแก้ UI หรือเปลี่ยน Product Requirement

## Owner Resolution

Product Owner เลือก `PROTO-R01: A` และให้ดำเนินการแก้ Must-fix จากนั้นยืนยันว่า Prototype ปัจจุบันเพียงพอแล้วเมื่อวันที่ 2026-12-02 จึงปิด Prototype Gate โดยไม่ต้องรอให้ Static Prototype เลียนแบบ Production behavior ทุกกรณี

สิ่งที่เพิ่มหลัง Review รอบแรก:

- Review Tools สำหรับ Default/Loading/Empty/Error/Closed/Permission และ Reduced Motion
- Ownership detail panel ที่อธิบาย role, source, localization และ workflow
- Search filters ใน URL, pagination, bathroom/move-in/amenity filters และ typed suggestions
- Hot Property carousel, Floor Plan/Video poster และ Compare compatibility/empty/unavailable states
- About, Services, Case Study, Content Hub, Article detail, SEO Landing และ Legal placeholder routes
- Back Office representative interactions สำหรับ Property filter/bulk state, Create state, Content types, Inquiry selection และ editor modals
- Responsive containment และ mobile filter flow เพิ่มเติม

Known limitations ที่ Product Owner ยอมรับ:

- เป็น Static Prototype; state บางส่วนอยู่ใน memory/local storage และไม่มี API/Database จริง
- การแก้ไข Back Office บาง flow จบที่ representative modal/toast ไม่ persist หลัง refresh
- การตรวจ Desktop และ representative mobile viewport ผ่านแล้ว แต่ exhaustive real-device/browser QA เป็นงานของ Production phase
- ข้อมูล Brand, Company, Legal และ Provider จริงยังคงเป็น Pending Business Input

## Executive Result

Prototype สื่อภาพรวมผลิตภัณฑ์และทิศทาง Modern Editorial Luxury ได้ดี โดยเฉพาะ Home, Listing Detail, Closed Listing, Discovery Collection, Dashboard, Property Editor, Dynamic Schema, POI, Hot Property และ Inquiry scope ที่ไม่กลายเป็น Booking/CRM

Review รอบแรกยังไม่แนะนำให้อนุมัติจนกว่าประเด็นต่อไปนี้จะถูกแก้หรือ Product Owner ยอมรับเป็น known limitations:

1. Mobile หลายหน้ามี horizontal overflow ทำให้หัวข้อ ปุ่ม ฟอร์ม และตารางถูกตัด
2. Prototype-wide controls ตาม Brief ยังไม่ครบหรือยังเป็นเพียง Demo label/toast
3. Search/Compare บาง business rule และ state สำคัญยังไม่ถูกสาธิต
4. Corporate/Content routes บางประเภทถูกรวมไว้ในหน้าเดียวหรือยังไม่มี flow แยก
5. Back Office บางหน้าดูเหมือนใช้งานได้ แต่ control สำคัญยังไม่เปลี่ยนข้อมูล/หน้ารายละเอียดจริง

## What Passes

| Area | Result | Evidence |
| --- | --- | --- |
| Visual direction | Pass | Navy/Gold, typography, photography และ spacing สอดคล้องกับทิศทางที่ยืนยัน |
| Demo safety | Pass | มี Demo labels และไม่สร้าง Company claims, booking หรือ real transaction |
| Core navigation | Pass | Route ที่ประกาศ 20 หน้าสามารถ render ได้ ไม่มี fatal page |
| Public property discovery concept | Pass | Home search, filters, collections, cards, favorite/compare entry และ related listings มองเห็นภาพรวม |
| Listing detail concept | Pass | Gallery, facts, amenities, approximate POI/map, Responsible Agent, LINE/Email/inquiry และ related listings |
| Closed listing | Pass | แจ้ง “ไม่พร้อมให้บริการแล้ว” และเสนอทางไปทรัพย์ใกล้เคียง |
| Contact scope | Pass | แยกผู้ค้นหา/เจ้าของทรัพย์/Agent, ใช้ชื่อ/เบอร์/ข้อความ, ไม่มี upload และระบุว่าไม่ใช่ Booking |
| Back Office information architecture | Pass | Dashboard, Property, Schema, POI, Collections, Hot, CSV, Content, Users และ Inquiries แยกขอบเขตชัด |
| Dynamic property attributes | Pass | สื่อแนวคิดเพิ่ม field ตาม Property Type โดยไม่สร้าง database column และไม่ควบคุม workflow |
| Role boundary concept | Pass | แสดง Admin/Manager/Agent และ protected Superadmin พร้อม Audit wording |
| Inquiry boundary | Pass | จำกัด New/Contacted/Closed/Spam และระบุว่าไม่มี assignment, pipeline, commission หรือ agent notification |
| Reduced-motion CSS | Pass with limitation | รองรับ `prefers-reduced-motion`; ยังขาด prototype toggle/demo control |

## Initial Review Findings and Revision Scope

### R1 — Responsive and Mobile Usability

Priority: **Must fix**

- Public Search, Listing Detail และ Compare มี content กว้างเกิน viewport; headline, action และ table content ถูกตัด
- Back Office Property List และ Property Editor มี title action, form control และ table ถูกตัดด้านขวา
- Horizontal overflow ทำให้ Mobile menu/language/action บางส่วนอยู่นอกพื้นที่ที่มองเห็น
- Prototype dock และ Admin bottom navigation ทับเนื้อหาบางช่วง
- ต้องทดสอบอย่างน้อย 360, 390, 768, 1024 และ desktop หลังแก้

Acceptance evidence:

- ไม่มี page-level horizontal overflow ที่ 360/390px
- ตารางที่จำเป็นใช้ local horizontal scroll โดยไม่ทำให้ทั้งหน้าเลื่อนด้านข้าง
- CTA, menu, form fields และ validation messages มองเห็นและกดได้ครบ
- fixed dock/navigation ไม่บัง primary action หรือเนื้อหาท้ายหน้า

### R2 — Prototype-wide Controls

Priority: **Must fix**

- Language toggle เปลี่ยนเพียงค่า `TH/EN` และ Toast; เนื้อหาหน้ายังไม่เปลี่ยนภาษา
- ไม่มี State Switcher สำหรับ Loading, Empty, Error, Closed และ Permission ตาม Brief
- Reduced Motion รองรับจาก OS แต่ไม่มี toggle/demo สำหรับ Product Review
- Ownership Overlay แสดงเพียง `BO/SYSTEM/CODE/PENDING`; ยังไม่มีรายละเอียด role, source, localization, preview/publish และ validation เมื่อเลือก region

Acceptance evidence:

- มีอย่างน้อยหนึ่ง representative route ที่สลับ TH/EN แล้วเห็น content จริงทั้งหน้า
- Reviewer เลือก state สำคัญได้โดยไม่แก้ source code
- Reviewer เปิด/ปิด reduced motion ได้ใน Prototype
- การเลือก ownership region เปิดรายละเอียดที่ตรงกับ Content Control Matrix

### R3 — Search and Discovery Flow

Priority: **Must fix**

- Filter state อยู่ใน JavaScript memory ไม่อยู่ใน URL จึงแชร์, refresh, back/forward แล้วคืนค่าไม่ได้
- ยังไม่มี bathroom, move-in และ typed location suggestion ที่ Brief ระบุ
- Dynamic amenity checkboxes แสดงผลแต่ไม่กรองจริง
- ยังไม่มี loading/error state และ pagination behavior
- Mobile filter เป็น panel ซ่อน/แสดง แต่ยังไม่เป็น drawer/flow ที่ใช้งานสะดวก
- Home Hot Property แสดงเป็น grid ไม่ใช่ carousel ตาม requirement

Acceptance evidence:

- Filter/sort/page ถูก serialize ลง URL และ restore ได้
- ทุก filter ที่แสดงต้องมีผล หรือระบุชัดว่าเป็น non-interactive preview
- มี Loading, Empty และ Error demo
- Hot Property มี carousel interaction หรือ Product Owner อนุมัติให้เปลี่ยน requirement เป็น grid

### R4 — Listing Detail and Compare Rules

Priority: **Must fix**

- Listing Detail ยังไม่สาธิต floor plan และ custom video poster
- Compare ไม่บังคับ same transaction type
- Compare default fallback เติมรายการเองเมื่อไม่มี selection ทำให้แยก empty state ไม่ได้
- ยังไม่มี unavailable-item state ที่ชัดเจนใน Compare

Acceptance evidence:

- มี floor plan และ video poster representative state โดยไม่ autoplay/เผย YouTube UI
- Compare ป้องกันหรืออธิบาย incompatible transaction type
- มี Empty, selected และ unavailable comparison states

### R5 — Corporate, Content and SEO Routes

Priority: **Must fix for “Full Prototype”**

- About และ Services มีเพียง section/teaser ยังไม่มี standalone route
- Portfolio มี case cards แต่ยังไม่มี Case Study detail flow
- มี Article/Area Guide detail เพียงหน้าเดียว แต่ไม่มี Content Hub index
- SEO Landing อาจตีความผ่าน Discovery Collection ได้ แต่ยังไม่ได้ label/สาธิต metadata ownership เป็น landing-page flow ชัดเจน
- Legal placeholders อยู่ใน wording/ownership บางจุด แต่ยังไม่มี Privacy/Cookie/Terms placeholder routes

Acceptance evidence:

- มี route representative ครบตาม Prototype Brief หรือบันทึกการลด scope ที่ Product Owner อนุมัติ
- Case Study/Article card ไปยัง detail ที่ตรงรายการ ไม่ใช่ทุกใบไปหน้าเดียวกัน
- แสดง content/SEO fields ที่ Back Office ควบคุม และ system-owned canonical/hreflang/robots อย่างชัดเจน

### R6 — Back Office Interaction Fidelity

Priority: **Must fix**

- Property List search/filter/checkbox เป็น visual controls แต่ยังไม่เปลี่ยนผลลัพธ์หรือ bulk state
- Inquiry list กดรายการอื่นแล้ว Toast ทำงาน แต่ detail ยังคงแสดง inquiry แรก
- Content Editor แสดง Home editor เป็นหลัก; Case Study และ Article editor ตาม Brief ยังไม่ถูกสาธิต
- Collections/POI/User actions หลายปุ่มเป็น Toast หรือไม่มี representative edit state จึงยังตรวจ flow ไม่ครบ
- Property create route ใช้ข้อมูลรายการแรกเป็นค่า default ทำให้ดูคล้าย Edit มากกว่า New state

Acceptance evidence:

- Control ที่ดู interactive ต้องเปลี่ยน state/route จริง หรือมีป้าย “Preview only” ชัดเจน
- Property Create แสดง empty/default create form
- Inquiry selection เปลี่ยน detail ตามรายการ
- มี representative edit flow สำหรับ Collection, POI, User permission และ Home/Case Study/Article content

## Route Review Matrix

| Route | Review result | Main note |
| --- | --- | --- |
| `#/home` | Partial | Visual ผ่าน; Hot Property ยังไม่เป็น carousel และ mobile overflow |
| `#/search` | Revise | Filters กว้างดีแต่ URL/state/mobile/loading/error/pagination ยังไม่ครบ |
| `#/property/:id` | Partial | Core detail ดี; mobile overflow, floor plan/video state ยังขาด |
| closed `#/property/:id` | Pass | Closed message และ alternative path ชัดเจน |
| `#/compare` | Revise | ต้องเพิ่ม transaction compatibility, empty/unavailable states และ mobile containment |
| `#/collection/:slug` | Pass with limitation | Dynamic collection concept ชัด; localized/SEO landing controls ยังไม่ครบ |
| `#/portfolio` | Partial | Corporate story ดี; Case Study cards ยังไม่มี detail route |
| `#/article` | Partial | Detail/Area Guide ดี; Content Hub index และ per-item routes ยังขาด |
| `#/contact` | Pass | Scope และ consent separation ตรง requirement |
| unknown route / 404 | Pass by code inspection | มี not-found state และทางกลับ Home |
| `#/admin` | Pass | Dashboard scope ตรงและไม่กลายเป็น sales dashboard |
| `#/admin/properties` | Revise | Controls ยังไม่ filter และ mobile table/title actions ถูกตัด |
| `#/admin/property/:id` | Revise | Coverage ดีมาก แต่ mobile และ create-state fidelity ต้องแก้ |
| `#/admin/schema` | Pass with limitation | Definition concept ชัด; edit/deprecate representative flow ยังจำกัด |
| `#/admin/locations` | Partial | Master/verification/relation concept มี; edit/import flow ยังจำกัด |
| `#/admin/collections` | Partial | Rules/preview/placement concept มี; create/edit flow ยังจำกัด |
| `#/admin/hot` | Pass with limitation | Order/rule concept มี; schedule interaction ยังไม่ครบ |
| `#/admin/import` | Pass with limitation | Step flow มี; download/file/result เป็น simulation |
| `#/admin/content` | Revise | Home editor ดี; Case Study/Article editor ยังขาด |
| `#/admin/users` | Partial | Boundary ชัด; invite/manage/permission state ยังเป็น simulation |
| `#/admin/inquiries` | Revise | Status conceptถูกต้อง แต่เลือก inquiry แล้ว detail ไม่เปลี่ยน |

## Product Owner Decisions

### `PROTO-R01` — Resolved Revision Direction

**[คำถามที่ต้องตอบ]** ต้องการให้ดำเนินการแบบใดต่อ?

- **A — Fix all Must-fix items (Recommended):** ปรับ Full Prototype ให้ตรง Brief ก่อนอนุมัติและก่อน Phase 0
- **B — Fix only Public + Mobile first:** แก้ Public UX, Search, Detail, Compare และ Responsive ก่อน แล้ว review Back Office รอบถัดไป
- **C — Accept known gaps:** ยอมรับ Prototype เป็น concept-only และย้าย gaps ไป Production backlog; ต้องบันทึก scope reduction รายข้อ

สถานะปัจจุบัน: **Answered `PROTO-R01: A` · Prototype accepted as sufficient**

## Gate Effect

- Prototype Gate: **ผ่านโดย Product Owner — approved as sufficient**
- Phase 0: **ยังไม่อนุญาต**
- Production dependencies/schema/source code: **ห้ามเริ่ม**
- ขั้นตอนถัดไป: final Engineering Execution Pack review และ explicit Phase 0 authorization
