# Use opaque revocable server-side sessions

Back Office จะใช้ session identifier แบบสุ่มและไม่มีข้อมูลผู้ใช้ภายใน Cookie ที่กำหนด HttpOnly, Secure และ SameSite โดยสถานะ session และสิทธิ์จริงอยู่ฝั่ง Server NestJS เป็นผู้ตรวจ authentication และ authorization ขั้นสุดท้าย, session ถูก rotate เมื่อ login หรือสิทธิ์เปลี่ยนและ revoke ได้ทันทีเมื่อ logout หรือเกิดเหตุด้านความปลอดภัย; token สำหรับ authentication ห้ามเก็บใน localStorage/sessionStorage และ state-changing requests ต้องมี CSRF/origin protection เพิ่มเติม
