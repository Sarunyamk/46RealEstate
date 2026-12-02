# Separate human audit events from operational telemetry

การกระทำสำคัญของ Superadmin, Admin, Manager/Back Office และ Agent จะถูกบันทึกเป็น Audit Event ที่ค้นย้อนหลังได้และไม่ปะปนกับ application logs, metrics, traces หรือ analytics โดย Audit Event เก็บ actor, action, target, timestamp และผลลัพธ์พร้อมข้อมูลเปลี่ยนแปลงที่เหมาะสม แต่หลีกเลี่ยง secrets และข้อมูลส่วนบุคคลที่ไม่จำเป็น; operational telemetry ใช้วินิจฉัยระบบและมี retention/access policy แยกจากหลักฐานการทำงานของบุคลากร
