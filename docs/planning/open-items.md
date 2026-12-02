# Open Items and Pending Business Inputs

สถานะล่าสุด: 2026-12-02

รายการนี้มีไว้กัน Agent เดาหรือสร้างข้อมูลเอง ไม่ใช่รายการที่อนุญาตให้ตัดสินใจแทนเจ้าของโครงการ

## Brand and Company Inputs

- [ ] โลโก้และรูปแบบการใช้งาน
- [ ] สีแบรนด์ฉบับอนุมัติ; ทิศทางปัจจุบันคือ Navy + Gold
- [ ] ฟอนต์ไทยและอังกฤษพร้อมสิทธิ์ใช้งาน
- [ ] ชื่อนิติบุคคล เลขทะเบียน ที่อยู่ เวลาทำการ และข้อมูลติดต่อ
- [ ] LINE Official Account, Email และหมายเลขโทรศัพท์จริง
- [ ] ประวัติ วิสัยทัศน์ บริการ ผลงาน และคำรับรองที่อนุญาตให้เผยแพร่
- [ ] ภาพบริษัทและภาพทรัพย์ที่มีสิทธิ์ใช้งาน

## Deployment Decisions

- [ ] Domain และ DNS owner
- [ ] Hosting/Cloud provider; ห้ามเลือกบริการมีค่าใช้จ่ายโดยไม่ได้รับอนุมัติ
- [ ] PostgreSQL, Typesense, Queue/Session Store และ Object Storage provider
- [ ] Email delivery provider หรือ SMTP account
- [ ] Tile source สำหรับ Production map; Prototype ใช้ Leaflet + OSM ตาม usage policy
- [ ] Analytics account, Search Console และ consent configuration
- [ ] Region ที่จัดเก็บข้อมูลและ Data Processing Agreements

## Legal and Privacy Review

- [ ] Privacy Notice และ lawful basis
- [ ] Cookie categories และ vendor list
- [ ] Retention Matrix
- [ ] Data Subject Request owner
- [ ] Incident/Data Breach procedure
- [ ] Terms of Use และ disclaimer ของข้อมูลประกาศ

## Provisional Operations Targets

- Availability, RPO และ RTO ยังเป็น provisional ตาม [Production Readiness](../operations/production-readiness.md)
- ต้องยืนยันหลัง Private Beta และข้อมูลใช้งานจริง 30–60 วัน

## Engineering Workflow Confirmation

ข้อเสนอเหล่านี้ถูกใช้ร่าง Engineering Execution Pack แต่ Product Owner ยังต้องยืนยันก่อนเริ่ม Phase 0:

- Foundation แล้วพัฒนาแบบ Vertical Slice
- `main` เป็น checked-in baseline, ใช้ short-lived `feature/*` และคง `demo` สำหรับ Prototype
- เตรียม Staging หลัง Repository Foundation โดยห้ามสมัครบริการมีค่าใช้จ่ายก่อนอนุมัติ
- ลำดับ Phase และ Exit Gate ตาม [Implementation Plan](./implementation-plan.md)

## Future Scope — Not MVP

- CRM และ Lead Pipeline
- Agent commission, revenue, ranking, target หรือ sales countdown
- Public/External Agent accounts และ self-publishing
- Booking, online payment, reservation และ contract management
- Map/draw-boundary search and commute-time routing
- Saved Search alerts and public notification preferences
- External market-price comparison/valuation
- Automated LINE conversation synchronization
- AI translation auto-publish

## Confirmed Prototype Follow-up

- Full interactive HTML prototype หลังเอกสารได้รับการยืนยันร่วมกัน
- ต้องมี Content Ownership Overlay ระบุสิ่งที่แก้ผ่าน Back Office, system-generated และ code-owned
- เก็บ Project Guide prototype ปัจจุบันเป็นโครงตั้งต้น และเลื่อนการเติมรายละเอียดจริงไปช่วงใกล้ Production หลัง Workflow และหน้าจอ Back Office มีความเสถียร เพื่อลดเอกสารล้าสมัยหรือการแก้ซ้ำ
