# Data Governance and PDPA Requirements

สถานะ: Product requirements confirmed; legal basis and retention periods require legal review before Production.  
ยืนยันล่าสุด: 2026-12-02

เอกสารนี้กำหนดพฤติกรรมของระบบ ไม่ใช่คำปรึกษากฎหมาย บริษัทต้องแต่งตั้ง Privacy Owner และให้ผู้เชี่ยวชาญยืนยัน Privacy Notice, lawful basis, retention และกระบวนการใช้สิทธิก่อนเปิดรับข้อมูลจริง

## Collection Principles

- แจ้ง Privacy Notice ก่อนหรือขณะเก็บข้อมูล
- เก็บข้อมูลเท่าที่จำเป็นสำหรับวัตถุประสงค์ที่แจ้ง
- แยกการรับทราบ Privacy Notice ออกจาก Marketing Consent
- Marketing Consent ต้องไม่ถูกเลือกไว้ล่วงหน้าและไม่เป็นเงื่อนไขของการส่ง Inquiry
- เก็บ Notice Version, เวลา และตัวเลือก Consent ที่เกี่ยวข้อง
- ห้ามส่งข้อมูลส่วนบุคคลไปยัง Analytics

## Public Inquiry Data

ข้อมูลขั้นต่ำที่อนุญาต:

- ชื่อ
- เบอร์โทรศัพท์
- ข้อความ
- Inquiry Type, Listing Code, ภาษา และ source context ที่ระบบเติมจากหน้าปัจจุบันเมื่อเกี่ยวข้อง

ห้ามขอบัตรประชาชน เอกสารสิทธิ์ สัญญา หรือข้อมูลการเงินผ่าน Public Form และ LINE เอกสารสำคัญต้องใช้ช่องทางปลอดภัยที่กำหนดภายหลัง

## Provisional Retention Matrix

| Data category | Default | Status |
| --- | --- | --- |
| Inquiry | 2 ปีหลังการติดต่อครั้งสุดท้าย | Provisional Legal Review |
| Marketing Consent | จนกว่าจะถอนหรือครบระยะที่อนุมัติ | Provisional Legal Review |
| Audit/Security Events | ตามความเสี่ยงและข้อกำหนดที่อนุมัติ | Pending Policy |
| Deal/Accounting Records | ตามกฎหมายและนโยบายบริษัท | Pending Legal Review |

เมื่อครบอายุ ระบบต้องลบหรือทำให้ไม่สามารถระบุตัวบุคคลได้ตาม policy ที่อนุมัติ และบันทึกผลของ retention job โดยไม่สร้างสำเนาข้อมูลส่วนบุคคลเพิ่มโดยไม่จำเป็น

## Data Subject Requests

- รองรับคำขอเข้าถึง แก้ไข ลบ ถอนความยินยอม และสิทธิอื่นที่กฎหมายรองรับ
- MVP ใช้ Form หรือ Email และจัดการผ่าน Back Office ไม่ต้องมี Self-service Portal
- ต้องตรวจตัวตนก่อนเปิดเผยหรือแก้ข้อมูล
- กำหนดผู้รับผิดชอบ สถานะ และกำหนดเวลาตอบกลับ
- บันทึกการดำเนินการเป็น Audit Event

## Cookie and Tracking Consent

- Necessary cookies ทำงานได้สำหรับ Security และ Session
- Analytics และ Marketing scripts ปิดไว้จนได้รับ consent ที่เกี่ยวข้อง
- UI ต้องมี Accept all, Reject non-essential และ Customize
- ผู้ใช้ถอนหรือเปลี่ยน consent ได้ภายหลัง
- Consent record ต้องมี policy/version และ timestamp

## Abuse Protection

- Rate limiting
- Honeypot
- Duplicate detection
- Risk-based CAPTCHA แทนการแสดง CAPTCHA ทุกครั้ง
- Server-side validation และ payload size limits

## Production Gate

- [ ] ระบุ Data Controller และ Privacy Contact
- [ ] ผู้เชี่ยวชาญอนุมัติ Privacy Notice และ lawful basis
- [ ] อนุมัติ Retention Matrix
- [ ] อนุมัติ Cookie categories และ vendor list
- [ ] ทดสอบ Data Subject Request workflow
- [ ] ทดสอบ Consent withdrawal
- [ ] ตรวจ Data Processing Agreements ของผู้ให้บริการภายนอก
- [ ] จัดทำ Incident/Data Breach procedure
