# Keep public search state in the URL

ตัวกรอง การเรียงลำดับ และหมายเลขหน้าของ Property Discovery จะถูกแทนค่าใน URL ที่แชร์และย้อนกลับมาเปิดได้ โดยผลลัพธ์มี pagination ที่เข้าถึงได้โดยไม่พึ่ง infinite scroll เพียงอย่างเดียว แนวทางนี้ถูกเลือกเพื่อให้ browser navigation, deep link, analytics และ SEO ทำงานบนสถานะเดียวกัน; UI อาจใช้ปุ่ม “ดูเพิ่มเติม” ได้ แต่ต้องไม่ทำให้หน้าถัดไปไม่มี URL ที่แน่นอน
