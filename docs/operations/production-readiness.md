# Production Readiness and Recovery Follow-up

สถานะ: Provisional — บันทึกไว้เพื่อกลับมาทบทวนภายหลัง  
ยืนยันล่าสุด: 2026-12-02  
เจ้าของการตัดสินใจ: Project Owner / Operations Owner (รอกำหนด)

เอกสารนี้เก็บงานด้าน Availability, Backup และ Recovery ที่ยังไม่ใช่ลำดับความสำคัญของ Requirement/Prototype ในปัจจุบัน ค่าเหล่านี้เป็นค่าเริ่มต้นสำหรับวางระบบและต้องปรับจากงบประมาณ ผู้ให้บริการ และข้อมูลการใช้งานจริง ห้าม hardcode ไว้ใน Business Logic

## Current Defaults

- Private Beta RPO: 24 ชั่วโมง
- Private Beta RTO: 8 ชั่วโมง
- Provisional public-site availability target: 99.9% ต่อเดือน
- Provisional Back Office availability target: 99.5% ต่อเดือน
- Provisional production RPO: 15 นาที
- Provisional production RTO: 4 ชั่วโมง

ค่า Production เป็นเป้าหมายชั่วคราว ยังไม่ถือเป็น SLA ที่รับรองกับลูกค้าหรือบุคคลภายนอก

## Required Before Private Beta

- [ ] เปิด Automated Database Backup อย่างน้อยวันละครั้ง
- [ ] เปิด Object Storage Versioning
- [ ] ตั้ง Alert เมื่อ Backup ล้มเหลว
- [ ] ทำ Restore Test สำเร็จอย่างน้อยหนึ่งครั้ง
- [ ] บันทึกขั้นตอน Restore และผู้รับผิดชอบ

## Required Before Accepting Public Leads

- [ ] ประเมิน Point-in-time Recovery ของ Database Provider
- [ ] ยืนยันพื้นที่จัดเก็บและระยะเวลาเก็บ Backup
- [ ] ทดสอบ Recovery ด้วยข้อมูลและขนาดใกล้เคียง Production
- [ ] ยืนยันช่องทาง Incident Alert และผู้รับผิดชอบนอกเวลาทำการ
- [ ] ตรวจว่า Inquiry, Audit Event และ Media Source Reference ถูกกู้คืนได้

## Review After 30–60 Days of Real Usage

- [ ] ตรวจ Traffic, Published Listings, Inquiry volume และ Storage growth
- [ ] ตรวจ Incident, Downtime และเวลาที่ใช้กู้ระบบจริง
- [ ] ตรวจค่าใช้จ่ายของ Database, Backup, Storage และ Monitoring
- [ ] ยืนยันหรือปรับ Availability target
- [ ] ยืนยันหรือปรับ RPO/RTO
- [ ] กำหนด Restore Drill schedule ระยะยาว
- [ ] เปลี่ยนค่าที่อนุมัติแล้วใน SRS, Runbook และ Infrastructure Configuration

## Change Boundaries

การเปลี่ยน Backup schedule, retention, RPO, RTO หรือ provider ควรกระทบ Deployment/Infrastructure Configuration และ Operations Runbook เป็นหลัก หากการเปลี่ยนแปลงจำเป็นต้องแก้ Domain หรือ Business Logic ให้ถือว่า Architecture boundary รั่วและต้องทบทวนก่อนดำเนินการ

## Related Decisions

- [Provider-neutral deployment topology](../adr/0015-provider-neutral-deployment-topology.md)
- [Audit trail separated from operational logs](../adr/0016-separate-audit-trail-from-operational-logs.md)
