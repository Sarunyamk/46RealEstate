# Feature Requirements

ข้อกำหนดนี้ขยายรายละเอียดจาก `srs.md` โดย Acceptance Criteria ทุกข้อเป็นพฤติกรรมที่ตรวจสอบได้

## 1. Corporate Portfolio and Content

### FR-C01 Home

Home ต้องมี Hero, primary property search, Hot Property carousel, transaction entry points, property type entry points, company introduction, services, selected Case Studies, latest Content Hub items และ contact CTA.

Acceptance:

- แสดงไทย/อังกฤษครบและรักษาภาษาเมื่อไปหน้าถัดไป
- Hot Property แสดงเฉพาะ Published + Available และนำรายการออกอัตโนมัติเมื่อสถานะเปลี่ยน
- Carousel ใช้ keyboard/touch ได้ หยุดเมื่อผู้ใช้โต้ตอบ และเคารพ reduced motion
- ทุกข้อความและรายการที่แก้ผ่าน Back Office ต้องระบุใน Content Control Matrix

### FR-C02 About and Services

- แสดงข้อมูลที่บริษัทอนุมัติเท่านั้น
- ห้ามสร้างรางวัล สถิติ ทีม หรือคำรับรองสมมติ
- Services ครอบคลุมซื้อ ขาย เช่า ฝากทรัพย์ เซ้ง และ Co-broker ตามบริการจริง

### FR-C03 Portfolio / Case Study

- Case Study แยกจาก Listing และอยู่ได้แม้ดีลหรือประกาศปิดแล้ว
- รองรับโจทย์ บริการ ผลลัพธ์ รูป และคำรับรองที่มีสิทธิ์ใช้
- มี Draft, Preview, Review, Publish, Scheduled Publish และ Version History

### FR-C04 Content Hub

- รองรับ Article, News, Transaction Guide และ Area Guide
- มี category, author, cover image, body, related content/listings และ SEO metadata
- ต้องผ่าน Bilingual Publication ก่อน Publish

## 2. Property Discovery

### FR-P01 Browse and Search

- Browse ซื้อ เช่า และเซ้งได้โดยไม่ Login
- Search ไทย/อังกฤษจากชื่อ โครงการ ทำเล รหัสประกาศ และข้อความที่อนุญาตให้ index
- Filter ใช้ร่วมกันได้: transaction, property type, location, price, bedrooms, bathrooms, canonical area, amenities และ dynamic filterable attributes
- Sort: latest, price ascending/descending และ area
- URL เก็บ filter/sort/page state; pagination มี URL ถาวร
- Empty state มีข้อความตามภาษาและปุ่มล้างตัวกรอง

### FR-P02 Property Type-aware Filters

- แสดงเฉพาะ filter ที่เกี่ยวข้องกับ Property Type/Transaction Type
- Dynamic Attribute ใช้เป็น filter ได้เมื่อ definition เปิด `filterable` และค่าถูกส่งไป Search Index
- Filter combination ที่ไม่มีผลลัพธ์ต้องไม่สร้าง SEO landing page อัตโนมัติ

### FR-P03 Listing Card

- แสดง cover, localized title, price, public location, property type, key facts, Listing Code และ badge ที่อนุมัติ
- Closed, Draft, Unpublished และ Archived ไม่ปรากฏใน public results
- Image มีขนาดกำหนดล่วงหน้า, alt text และ fallback

### FR-P04 Listing Detail

- Gallery, floor plan, transaction price/terms, description, type-specific attributes, amenities, public location, nearby places, approximate map, optional video/tour, Responsible Agent, contact actions, favorite, share, compare, related listings, Listing Code, last-updated date และ disclaimer
- Private Address, owner contact และ internal notes ห้ามรั่วสู่ public payload
- YouTube ใช้ custom poster; iframe โหลดหลัง user action และยอมรับว่า YouTube UI/branding อาจปรากฏ
- Closed Listing แสดง “ไม่พร้อมให้บริการแล้ว” และ related alternatives ที่ยัง Available

### FR-P05 Related Listings

- เลือกจาก transaction, type, location และ price proximity
- แสดงเฉพาะ Published + Available, ไม่ซ้ำรายการเดิม
- ขยายพื้นที่/ราคาเป็นลำดับเมื่อผลไม่พอโดยไม่แสดงข้อมูลปิด

### FR-P06 Compare

- เปรียบเทียบได้สูงสุด 4 Listings ใน transaction type เดียวกัน
- Type เดียวกันแสดง core fields และ dynamic attributes ที่ `comparable`
- ต่าง type แสดงเฉพาะ core fields ที่มีความหมายร่วมกัน
- เก็บ selection ใน browser; ไม่ต้องมีบัญชี
- นำ Closed/Unpublished item ออกพร้อมข้อความแจ้ง

### FR-P07 Favorites and Share

- Favorite อยู่ใน browser และแจ้งว่าหายได้เมื่อผู้ใช้ล้างข้อมูล
- Share/copy ใช้ canonical localized URL ของ Listing

## 3. Public Inquiries

### FR-I01 Unified Inquiry Form

- Contact, Listing Inquiry, Property Submission, Property Requirement และ Partner Inquiry ใช้ form engine เดียวกัน
- User กรอกชื่อ เบอร์โทร และข้อความ
- ระบบเติม Inquiry Type, locale, source context และ Listing Code/URL เมื่อเกี่ยวข้อง
- ไม่มีรูป เอกสาร ข้อมูลการเงิน หรือรายละเอียดทรัพย์แบบยาว
- Privacy Notice acknowledgment แยกจาก optional Marketing Consent

### FR-I02 Inquiry Processing

- บันทึก Inquiry สำเร็จก่อนส่ง acknowledgement หรือ central-company Email
- Status มี New, Contacted, Closed, Spam เท่านั้น
- ไม่มี assignment, pipeline, commission, agent notification หรือ SLA automation
- Duplicate detection เพียง flag/link ให้ตรวจ ไม่ auto-merge
- ส่งหมายเลขอ้างอิงและแจ้งว่า Inquiry ไม่ใช่การจอง
- เป้าหมายทางธุรกิจคือเจ้าหน้าที่ติดต่อกลับภายในหนึ่งวันทำการ แต่ไม่ต้องมี alert engine ใน MVP

### FR-I03 Direct Contact

- โทร, Email และ LINE ใช้ข้อมูลบริษัทหรือ Responsible Agent ที่ได้รับอนุญาต
- LINE conversation ไม่ sync เข้า Back Office อัตโนมัติ

## 4. Back Office — Property Publishing

### FR-A01 Authentication and Accounts

- ไม่มี Public Signup; Admin เชิญ Internal User ผ่าน single-use link
- Opaque server-side session, secure cookie, MFA สำหรับ Superadmin/Admin และอย่างน้อยผู้มี Publish permission
- Admin จัดการ ordinary user/role/status แต่แตะ Superadmin ไม่ได้

### FR-A02 Property, Unit and Listing CRUD

- Manager สร้าง ดู แก้ Archive Property/Unit และสร้าง Listing แยกขาย/เช่า/เซ้งได้
- Listing เดียวมี Publication Status และ Transaction Status แยกกัน
- Preview localized page ก่อน Publish
- Published record ห้าม hard-delete
- บันทึก Creator, Assignee, created/updated/published timestamps และ Audit Events

### FR-A03 Dynamic Property Schema

- Admin และ Manager จัดการ Property Type, template, Attribute Definition, options, validation, visibility, filterability และ comparability ได้
- Manager มี business-schema capability เป็นค่าเริ่มต้น แต่ Admin เพิกถอน capability รายบุคคลได้
- Core Property Field สร้าง/ลบจาก UI ไม่ได้
- Definition ที่มีค่าแล้วเปลี่ยน data type ตรง ๆ ไม่ได้; deprecate แล้วสร้างใหม่

### FR-A04 Media from Google Drive

- Back Office รับ Drive file/folder link แทน upload
- Worker ตรวจ permission/type/size, import เข้า managed storage, สร้าง image variants และเก็บ source reference
- ห้าม public page hotlink Drive
- รองรับ cover, ordering, alt text ไทย/อังกฤษ และ floor plan

### FR-A05 Hot Property

- Manager เลือก ลำดับ และ schedule Hot Property ได้
- ระบบบังคับ Published + Available และถอดอัตโนมัติเมื่อไม่เข้าเงื่อนไข

### FR-A06 CSV Import/Export

- Manager ดาวน์โหลด versioned CSV Template และกรอกหลาย Property/Listing
- Import มี upload, preview, validation, per-row errors และ explicit confirmation
- Invalid rows ไม่ถูกบันทึกเงียบ ๆ; transaction/batch policy ต้องชัดเจน
- Import สร้าง Audit Event และ export ข้อมูลส่วนบุคคลต้องมี permission/audit
- Dynamic attributes ใช้ stable key ไม่ใช้ localized label เป็น column identity

### FR-A07 Inquiry Inbox

- แสดงรายการและรายละเอียดขั้นต่ำ ค้นตามวันที่/type/listing/status ได้
- เปลี่ยน New, Contacted, Closed, Spam
- ไม่มี CRM pipeline หรือ agent assignment

### FR-A08 Corporate CMS

- Admin จัดการ Home, About, Services, Portfolio, Content Hub, Landing Page, Contact และ legal pages
- Manager ทำได้เมื่อได้รับ content capability
- SEO mechanics สร้างโดยระบบ; editor แก้เฉพาะ approved controls

## 5. Internationalization

- ทุก publishable content ต้องมีไทย/อังกฤษผ่าน review
- URL แยก `/th` และ `/en`; language switch รักษา entity/filter context
- Listing Code คงเดิม; localized slug เปลี่ยนได้และสร้าง redirect
- THB เป็นค่าเริ่มต้นและเก็บ currency code
- Canonical area เป็น sqm; land แสดงไร่–งาน–ตารางวาพร้อม conversion กลาง

## 6. Future Scope

Future scope ที่ห้าม Agent แอบรวมใน MVP: public accounts, self-publishing, booking/payment, CRM, commission, sales countdown/ranking, map search, automated LINE sync และ AI translation auto-publish.
