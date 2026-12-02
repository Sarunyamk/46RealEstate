# Keep deployment topology provider-neutral

Production topology จะแยก Next.js บน managed runtime/CDN, NestJS API และ Worker เป็น container, managed PostgreSQL, Typesense, queue/session store และ S3-compatible object storage/CDN พร้อม Development, Staging และ Production ที่แยกข้อมูลและ secrets กัน เอกสารกำหนด capability และ contract ที่ต้องการแทนการผูกกับชื่อ cloud provider; การเลือกผู้ให้บริการจริงเป็น deployment decision ที่พิจารณาจากงบประมาณ ภูมิภาคข้อมูล การดูแล และ SLA ก่อนเปิดใช้งาน
