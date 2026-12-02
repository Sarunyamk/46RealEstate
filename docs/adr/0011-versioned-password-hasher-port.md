# Use a version-aware password hasher port

Authentication use cases จะพึ่ง PasswordHasher port ที่ระบบเป็นเจ้าของและรองรับการสร้าง hash, ตรวจ password กับ stored hash และรายงานว่าควร rehash หรือไม่ โดยไม่ import Argon2, bcrypt หรือ library-specific types ค่าเริ่มต้นใช้ Argon2id; adapter สามารถตรวจรูปแบบ hash รุ่นเก่าและเมื่อยืนยันสำเร็จให้สร้าง hash ด้วย policy ปัจจุบัน การเปลี่ยน algorithm, cost หรือ library จึงกระทบเฉพาะ adapter และ migration policy ไม่กระทบ AuthService หรือ Domain
