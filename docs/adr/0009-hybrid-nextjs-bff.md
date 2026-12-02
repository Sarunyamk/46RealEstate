# Use a hybrid Next.js backend-for-frontend

First-party browser clients จะไม่เรียก NestJS โดยตรง: interaction และ mutation จาก Client Component ผ่าน Next.js Route Handler/BFF ก่อนถึง NestJS เพื่อจัดการ same-origin session, CSRF และการปรับรูปแบบ request/response อย่างบาง ขณะที่ Server Component เรียก NestJS โดยตรงเพื่อหลีกเลี่ยง network hop ซ้ำในการ render สำหรับ SEO และ initial data; media ส่งจาก CDN/Object Storage โดยตรง NestJS ยังคงเป็นผู้ตรวจ authorization และ business rules ขั้นสุดท้าย และ BFF จะไม่เป็น catch-all proxy หรือแหล่ง business logic อีกชุด
