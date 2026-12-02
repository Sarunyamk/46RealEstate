# Process integrations through a worker and transactional outbox

Monorepo จะมี `apps/worker` สำหรับงานเบื้องหลัง เช่น Drive image import, image variants, search indexing, email, scheduled publishing, sitemap และ cache revalidation การเปลี่ยนข้อมูลสำคัญจะบันทึก domain event ลง Transactional Outbox ใน transaction เดียวกับข้อมูลธุรกิจ แล้ว Worker จึงส่งต่อพร้อม retry และ idempotency; เมื่อข้อมูลสาธารณะเปลี่ยน Worker จะขอให้ Next.js revalidate เฉพาะ route หรือ cache tag ที่เกี่ยวข้องแทนการล้าง cache ทั้งเว็บไซต์
