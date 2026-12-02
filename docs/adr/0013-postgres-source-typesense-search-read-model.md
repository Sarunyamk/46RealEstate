# Keep PostgreSQL authoritative and Typesense disposable

PostgreSQL เป็นแหล่งข้อมูลจริงของ Property, Listing และ Translation ส่วน Typesense เป็น read model สำหรับการค้นหาไทย–อังกฤษ, autocomplete, typo tolerance, facets และ filters โดยรับเฉพาะข้อมูลที่อนุญาตให้ค้นหาสาธารณะ NestJS เข้าถึงผ่าน ListingSearch port และห้ามให้ business workflow พึ่งข้อมูลที่มีอยู่เฉพาะใน Typesense; ดัชนีต้องลบและสร้างใหม่จาก PostgreSQL ได้ เพื่อให้เปลี่ยน search provider หรือกู้ระบบโดยไม่สูญเสียข้อมูลต้นฉบับ
