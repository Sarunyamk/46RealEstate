# 46 Real Estate Full Interactive Prototype

Prototype นี้เป็น static HTML/CSS/JavaScript เพื่อยืนยัน UX, feature scope, responsive behavior และขอบเขตสิ่งที่แก้ผ่าน Backoffice ก่อนเริ่ม production code

> Product Owner ยืนยันว่า Prototype เพียงพอสำหรับปิด Prototype Gate แล้วเมื่อ 2026-12-02 รายละเอียดและ known limitations อยู่ใน [`../docs/prototype/product-review.md`](../docs/prototype/product-review.md)

## Run

เปิดผ่าน static HTTP server จาก repository root เช่น:

```powershell
python -m http.server 4173 -d prototype
```

แล้วเปิด `http://localhost:4173/#/home`

## Prototype rules

- ข้อมูลทั้งหมดเป็น Demo ไม่ใช่ประกาศจริงหรือข้อมูลบริษัทจริง
- เปิด `Content ownership` ด้านล่างเพื่อดูว่าแต่ละส่วนเป็น `BO`, `SYSTEM`, `CODE` หรือ `PENDING`
- เปิด `Review tools` เพื่อสลับ representative states และ Reduced Motion
- State ถูกจำลองในหน่วยความจำและ Local Storage; refresh อาจรีเซ็ตข้อมูล Backoffice
- Leaflet/OpenStreetMap และภาพ Demo ต้องใช้อินเทอร์เน็ต หากโหลดไม่ได้ UI fallback ยังคงแสดงได้
- Prototype ไม่ใช่ production implementation และไม่ใช่ระบบ Booking/CRM
- รองรับตัวอย่าง Location/POI filters, Discovery Collections และระยะทางโดยประมาณตาม Requirement ล่าสุด
- คู่มือการตัดสินใจและการเตรียมข้อมูลอยู่ที่ [`../guide/`](../guide/README.md)
