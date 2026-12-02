# Use fixed core fields with configurable property attributes

Property และ Listing จะใช้ Hybrid Schema: ข้อมูลที่ workflow, identity, pricing, location, status, audit และ critical search พึ่งพาเป็น fixed core fields ส่วนข้อมูลเฉพาะประเภททรัพย์เป็น Property Attribute Definition ที่ Admin จัดการจาก Back Office โดยกำหนด key, label ไทย/อังกฤษ, data type, required, options, unit, applicable property types, visibility, filterability, comparability, order และ validation; ค่าที่ผ่าน validation เก็บเป็น flexible attribute data และส่งเป็น projection ไป Search Index จึงเพิ่มหัวข้ออย่าง “ส่วนกลาง” หรือ “ผังสี” ได้โดยไม่แก้ Database Schema หรือ Source Code

## Considered Options

- กำหนดฟิลด์เฉพาะประเภททั้งหมดใน Code: type-safe แต่ทุกการเพิ่มหัวข้อต้อง deploy และไม่ตรงกับความต้องการให้ธุรกิจปรับเอง
- ให้สร้างฟิลด์อิสระทุกอย่าง: flexible สูงแต่ทำให้ workflow, permission, SEO และข้อมูลหลักไม่มีความหมายคงที่

Dynamic attributes ห้ามควบคุม business workflow, permission หรือ publication logic การเปลี่ยน data type ของ definition ที่มีค่าใช้งานแล้วต้อง deprecate definition เดิมและสร้างใหม่ การเปลี่ยน definition, role และ user status ต้องสร้าง Audit Event; Admin จัดการผู้ใช้และบทบาทได้แต่ห้ามแก้หรือมอบสิทธิ์ Superadmin ส่วน Manager ใช้ template และได้รับสิทธิ์จัดการ schema เพิ่มได้เฉพาะเมื่อ Superadmin มอบ capability โดยตรง
