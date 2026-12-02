(() => {
  "use strict";

  const STORAGE_KEY = "46re-project-guide-v1";
  const statuses = {
    pending: "ยังไม่ตัดสินใจ",
    waiting: "รอข้อมูล",
    approved: "อนุมัติแล้ว",
    done: "เสร็จแล้ว"
  };

  const navItems = [
    ["overview", "⌂", "ภาพรวม"],
    ["decisions", "◆", "เรื่องที่ต้องตัดสินใจ"],
    ["inputs", "▣", "ข้อมูลที่ต้องเตรียม"],
    ["backoffice", "✦", "คู่มือ Backoffice"],
    ["csv", "⇩", "คู่มือ CSV"],
    ["content", "✎", "บทความและ SEO"],
    ["costs", "฿", "บัญชีและค่าใช้จ่าย"],
    ["launch", "✓", "Launch Checklist"],
    ["roadmap", "◫", "Roadmap"]
  ];

  const decisionItems = [
    item("domain", "เลือกชื่อ Domain หลัก", "ยืนยันชื่อที่ต้องการ ผู้ถือครอง และผู้มีสิทธิ์แก้ DNS", "Deployment", "ผู้บริหาร", true, true),
    item("hosting", "อนุมัติ Hosting และงบประมาณ", "เลือกภายหลังจากประเมิน Traffic, Storage, Backup และ Support", "Deployment", "ผู้บริหาร / Technical", true, true),
    item("company-email", "กำหนดอีเมลบริษัท", "อีเมลติดต่อสาธารณะ อีเมลแจ้งเตือน และบัญชีผู้ดูแลต้องแยกหน้าที่", "Account", "ผู้บริหาร", true, true),
    item("line-oa", "ยืนยัน LINE Official Account", "ส่ง LINE ID, QR/URL และผู้ดูแลบัญชีสำหรับปุ่มติดต่อ", "Contact", "Marketing", true, false),
    item("public-location", "นโยบายแสดงตำแหน่งทรัพย์", "กำหนดว่าประเภทใดแสดงพิกัดโดยประมาณหรือแสดงตำแหน่งจริงได้", "Privacy", "ผู้บริหาร", true, false),
    item("languages", "ยืนยันเนื้อหาภาษาไทย/อังกฤษ", "ระบุว่าใครตรวจคำแปลและหน้าใดต้องพร้อมก่อนเปิด", "Content", "Marketing", false, false),
    item("inquiry-owner", "กำหนดผู้รับผิดชอบ Inquiry", "ใครรับ Email/LINE และเวลาที่คาดว่าจะติดต่อกลับ", "Operations", "ผู้บริหาร", true, false),
    item("privacy", "อนุมัติ Privacy Notice และ Consent", "ต้องให้ผู้เชี่ยวชาญตรวจข้อความจริงก่อนรับข้อมูลลูกค้า", "Legal", "ผู้บริหาร / Legal", true, true),
    item("map-provider", "ยืนยันแหล่ง Map Tile สำหรับ Production", "Prototype ใช้ Leaflet/OSM แต่ Production ต้องตรวจ policy และปริมาณการใช้งาน", "Provider", "Technical", false, true),
    item("analytics", "เลือก Analytics และ Cookie Policy", "กำหนดเครื่องมือ Metrics และการขอ Consent ก่อนเปิดใช้งาน", "Analytics", "Marketing / Legal", false, true)
  ];

  const inputItems = [
    item("legal-name", "ชื่อนิติบุคคลและข้อมูลจดทะเบียน", "ชื่อไทย/อังกฤษ เลขทะเบียน ที่อยู่ และข้อมูลออกใบเสร็จถ้าจำเป็น", "Company", "ผู้บริหาร", true),
    item("contact", "ข้อมูลติดต่อสาธารณะ", "เบอร์โทร Email LINE เวลาทำการ และ Social Media", "Company", "Marketing", true),
    item("logo", "Logo ฉบับใช้งานจริง", "ไฟล์ SVG/AI/PDF พร้อมเวอร์ชันพื้นสว่าง พื้นเข้ม และสิทธิ์ใช้งาน", "Brand", "Marketing", true),
    item("brand", "Brand Guideline", "สี ฟอนต์ น้ำเสียง และข้อห้ามการใช้ Logo", "Brand", "Marketing", false),
    item("company-story", "ประวัติและจุดเด่นบริษัท", "เรื่องราว บริการ พื้นที่ให้บริการ และเหตุผลที่ลูกค้าควรเลือกบริษัท", "Portfolio", "ผู้บริหาร", true),
    item("team-photos", "ภาพทีมและสำนักงาน", "ภาพแนวนอน/แนวตั้งคุณภาพสูง พร้อมการอนุญาตให้เผยแพร่", "Portfolio", "Marketing", false),
    item("case-studies", "ผลงานหรือ Case Study", "โจทย์ บริการ ผลลัพธ์จริง รูปที่ใช้ได้ และผู้อนุมัติ", "Portfolio", "ผู้บริหาร", false),
    item("testimonials", "รีวิวที่ได้รับอนุญาต", "ข้อความจริง ชื่อที่แสดงได้ และหลักฐานการยินยอม", "Portfolio", "Marketing", false),
    item("property-media", "มาตรฐานรูป Property", "ภาพปก ลำดับภาพ อัตราส่วนขั้นต่ำ และสิ่งที่ห้ามติดในภาพ", "Property", "Manager", true),
    item("agent-profiles", "ข้อมูล Agent", "ชื่อ รูป ช่องทางติดต่อ ขอบเขตงาน และสถานะอนุญาตให้แสดง", "People", "Admin", false),
    item("seo-seed", "หัวข้อและทำเลสำคัญ", "ประเภททรัพย์ ย่าน สถานี โรงเรียน และคำค้นที่ธุรกิจต้องการเน้น", "SEO", "Marketing", false),
    item("legal-copy", "เอกสารกฎหมาย", "Privacy Notice, Cookie Notice, Terms และ Disclaimer ฉบับอนุมัติ", "Legal", "Legal", true)
  ];

  const launchItems = [
    item("launch-content", "เนื้อหาและรูปจริงผ่านการอนุมัติ", "ไม่มี Demo copy รูป placeholder หรือข้อมูลที่ยังไม่ได้รับอนุญาต", "Content", "Marketing", true),
    item("launch-contact", "ทดสอบ Email, LINE และแบบฟอร์ม", "ผู้รับผิดชอบได้รับข้อความและทราบขั้นตอนตอบกลับ", "Operations", "Manager", true),
    item("launch-roles", "ตรวจสิทธิ์ทุก Role", "Agent, Manager, Admin และ Superadmin เห็นและแก้ได้ตามขอบเขต", "Security", "Admin / QA", true),
    item("launch-seo", "ตรวจ SEO Technical", "Metadata, canonical, hreflang, sitemap, robots และ structured data ถูกต้อง", "SEO", "Technical / Marketing", true),
    item("launch-privacy", "Privacy และ Consent พร้อม", "เอกสารจริง การเก็บ consent และ retention ได้รับอนุมัติ", "Legal", "Legal", true),
    item("launch-backup", "Backup และ Restore Test ผ่าน", "มีผู้รับผิดชอบ Alert และขั้นตอนกู้คืนที่ทดสอบแล้ว", "Operations", "Technical", true),
    item("launch-performance", "Performance และ Responsive ผ่าน", "ตรวจมือถือ 360px ขึ้นไป รวม LCP, INP, CLS และ reduced motion", "Quality", "QA / Technical", false),
    item("launch-analytics", "Analytics และ Search Console พร้อม", "ตรวจ event ที่จำเป็นโดยไม่ส่งข้อมูลส่วนตัว", "Analytics", "Marketing / Technical", false),
    item("launch-domain", "Domain, DNS และ HTTPS พร้อม", "ยืนยันเจ้าของบัญชี วันหมดอายุ และผู้มีสิทธิ์แก้ไข", "Deployment", "Technical", true),
    item("launch-rollback", "มีแผน Rollback และผู้ตัดสินใจ", "ทราบวิธีกลับเวอร์ชันก่อนหน้าและช่องทางแจ้ง Incident", "Operations", "ผู้บริหาร / Technical", true)
  ];

  const state = loadState();
  const main = document.querySelector("#main-content");
  const nav = document.querySelector("#primary-nav");

  function item(id, title, detail, category, owner, critical = false, cost = false) {
    return { id, title, detail, category, owner, critical, cost };
  }

  function loadState() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { items: {}, updatedAt: null }; }
    catch { return { items: {}, updatedAt: null }; }
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const target = document.querySelector("#save-state");
    if (target) target.textContent = `บันทึกล่าสุด ${new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}`;
  }

  function getStatus(id) { return state.items[id] || "pending"; }
  function setStatus(id, value) { state.items[id] = value; saveState(); }
  function completedCount(items) { return items.filter(x => ["approved", "done"].includes(getStatus(x.id))).length; }
  function allItems() { return [...decisionItems, ...inputItems, ...launchItems]; }

  function renderNav() {
    nav.innerHTML = navItems.map(([id, icon, label]) => `<button class="nav-button" type="button" data-view-link="${id}"><span class="nav-icon">${icon}</span><span>${label}</span></button>`).join("");
  }

  function pageHead(eyebrow, title, description) {
    return `<header class="page-head"><div><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p>${description}</p></div><div class="last-review">Prototype · 2 ธ.ค. 2026</div></header>`;
  }

  function progress(items) {
    const done = completedCount(items);
    return items.length ? Math.round(done / items.length * 100) : 0;
  }

  function checklist(items, key) {
    return `<div class="filter-bar"><input type="search" placeholder="ค้นหารายการ..." aria-label="ค้นหารายการ" data-list-search="${key}"><select data-list-status="${key}" aria-label="กรองตามสถานะ"><option value="all">ทุกสถานะ</option>${Object.entries(statuses).map(([v,l]) => `<option value="${v}">${l}</option>`).join("")}</select><select data-list-category="${key}" aria-label="กรองตามหมวด"><option value="all">ทุกหมวด</option>${[...new Set(items.map(x => x.category))].map(x => `<option>${x}</option>`).join("")}</select></div><div class="checklist" data-list="${key}">${items.map(checkItem).join("")}</div><div class="empty" data-empty="${key}" hidden>ไม่พบรายการตามตัวกรอง</div>`;
  }

  function checkItem(entry) {
    const status = getStatus(entry.id);
    return `<article class="check-item" data-entry data-title="${escapeHtml(entry.title + " " + entry.detail)}" data-category="${entry.category}" data-status="${status}"><input class="check-box" type="checkbox" data-check="${entry.id}" aria-label="ทำเครื่องหมาย ${escapeHtml(entry.title)}" ${["approved","done"].includes(status) ? "checked" : ""}><div><h3 class="item-title">${entry.title}</h3><p class="item-detail">${entry.detail}</p><div class="item-meta"><span class="tag">${entry.category}</span><span class="tag">เจ้าของ: ${entry.owner}</span>${entry.critical ? '<span class="tag critical">ต้องมีก่อนเปิดจริง</span>' : ""}${entry.cost ? '<span class="tag cost">อาจมีค่าใช้จ่าย</span>' : ""}</div></div><select class="status-select" data-status-for="${entry.id}" data-status="${status}" aria-label="สถานะ ${escapeHtml(entry.title)}">${Object.entries(statuses).map(([v,l]) => `<option value="${v}" ${v === status ? "selected" : ""}>${l}</option>`).join("")}</select></article>`;
  }

  function overviewView() {
    const items = allItems();
    const totalDone = completedCount(items);
    const pct = progress(items);
    return `<section class="hero"><div><span class="eyebrow">EXECUTIVE DECISION CENTER</span><h1>จาก Prototype<br>ไปสู่เว็บไซต์ที่พร้อมใช้จริง</h1><p>รวมสิ่งที่ผู้บริหารต้องตัดสินใจ ข้อมูลที่ทีมต้องส่ง คู่มือทำงาน และเงื่อนไขก่อนเปิดระบบไว้ในที่เดียว เพื่อลดการตกหล่นระหว่างประชุมและพัฒนา</p><div class="hero-actions"><button class="button button-primary" data-view-link="decisions">เริ่มจากเรื่องที่ต้องตัดสินใจ</button><button class="button button-quiet" data-view-link="inputs">ดูข้อมูลที่ต้องเตรียม</button></div></div><aside class="progress-panel"><div class="progress-ring" style="--value:${pct}"><span class="progress-value">${pct}%</span></div><p>${totalDone} จาก ${items.length} รายการพร้อมแล้ว</p></aside></section><section class="metric-grid"><article class="metric"><small>เรื่องที่อนุมัติแล้ว</small><strong>${completedCount(decisionItems)}/${decisionItems.length}</strong></article><article class="metric"><small>ข้อมูลที่พร้อม</small><strong>${completedCount(inputItems)}/${inputItems.length}</strong></article><article class="metric"><small>Launch checks ผ่าน</small><strong>${completedCount(launchItems)}/${launchItems.length}</strong></article><article class="metric"><small>รายการสำคัญที่ยังค้าง</small><strong>${items.filter(x => x.critical && !["approved","done"].includes(getStatus(x.id))).length}</strong></article></section><div class="section-title"><div><h2>เริ่มจากตรงไหนดี</h2><p>เลือกตามหน้าที่และสถานะปัจจุบัน</p></div></div><section class="grid-3"><article class="card guide-card"><span class="eyebrow">ผู้บริหาร</span><h3>ตัดสินใจและอนุมัติ</h3><p>Domain, งบประมาณ, ช่องทางติดต่อ, Privacy และเจ้าของงาน</p><button class="button button-quiet" data-view-link="decisions">เปิด Decision List</button></article><article class="card guide-card"><span class="eyebrow">Marketing / Content</span><h3>เตรียมข้อมูลจริง</h3><p>ข้อมูลบริษัท รูป Portfolio ข้อมูล Agent และเนื้อหาสำหรับ SEO</p><button class="button button-quiet" data-view-link="inputs">เปิด Input Checklist</button></article><article class="card guide-card"><span class="eyebrow">Operations</span><h3>ทดลอง Workflow</h3><p>สร้าง Property, จัดการ Carousel, Import CSV และตรวจขั้นตอนก่อนเปิด</p><button class="button button-quiet" data-view-link="backoffice">เปิดคู่มือ</button></article></section><div class="section-title"><div><h2>ขอบเขตระบบที่กำลังออกแบบ</h2></div></div><section class="grid-3"><article class="card"><h3>Public Website</h3><p>Portfolio บริษัท, ค้นหา Listing, หน้า Property, บทความ, SEO และการติดต่อผ่าน Email/LINE</p></article><article class="card"><h3>Back Office</h3><p>จัดการ Property/Listing, ราคา, สถานะ, Agent, Hot Property, Carousel, POI และ Content</p></article><article class="card"><h3>ไม่ใช่ CRM/Booking</h3><p>ไม่มีการจอง ชำระเงิน ระบบคอมมิชชัน หรือ Pipeline การขายใน MVP</p></article></section>`;
  }

  function decisionsView() { return `${pageHead("BUSINESS INPUT", "เรื่องที่ผู้บริหารต้องตัดสินใจ", "รายการนี้ไม่ตัดสินใจแทนบริษัท แต่ช่วยบอกว่าต้องคุยเรื่องอะไร ใครเป็นเจ้าของ และอะไรมีผลต่อค่าใช้จ่ายหรือการเปิดระบบ")}${checklist(decisionItems, "decisions")}`; }
  function inputsView() { return `${pageHead("CONTENT READINESS", "ข้อมูลและไฟล์ที่ต้องเตรียม", "ใช้เป็นรายการส่งมอบจากผู้บริหาร Marketing และ Back Office โดยห้ามใช้ข้อมูลสมมติแทนข้อมูลบริษัทจริงในการเปิด Production")}${checklist(inputItems, "inputs")}`; }

  function backofficeView() {
    return `${pageHead("OPERATIONS GUIDE", "คู่มือ Back Office", "เส้นทางการทำงานตัวอย่างสำหรับผู้ดูแลทรัพย์ คู่มือจริงต้องอัปเดตตามหน้าจอ Production และสิทธิ์ของแต่ละ Role")}<section class="grid-2"><article class="card guide-card"><span class="eyebrow">PROPERTY</span><h2>สร้าง Property และ Listing</h2><ol class="step-list"><li><span>ตรวจว่ามี Property/โครงการนี้แล้วหรือไม่ เพื่อป้องกันข้อมูลซ้ำ</span></li><li><span>เลือก Property Type และกรอก Core Fields เช่น ที่ตั้ง พื้นที่ และรายละเอียดหลัก</span></li><li><span>กรอก Dynamic Attributes ตามประเภททรัพย์ เช่น ส่วนกลางหรือข้อมูลที่ดิน</span></li><li><span>สร้าง Listing แยกตาม Sale, Rental หรือ Transfer พร้อมราคาและเงื่อนไข</span></li><li><span>เพิ่มรูปจากแหล่งที่อนุญาต เลือกภาพปก และตรวจ Public Location</span></li><li><span>Preview ก่อน Publish และบันทึกผู้รับผิดชอบ Listing</span></li></ol></article><article class="card guide-card"><span class="eyebrow">PUBLISHING</span><h2>แก้ไขและเปลี่ยนสถานะ</h2><ol class="step-list"><li><span>ค้นหาด้วยรหัส Property/Listing ไม่พึ่งชื่อเพียงอย่างเดียว</span></li><li><span>ตรวจข้อมูลล่าสุดก่อนแก้ราคา สถานะ และวันที่พร้อมเข้าอยู่</span></li><li><span>ใช้ Publish/Unpublish ตาม Workflow; ข้อมูลที่เผยแพร่แล้วต้องมี Audit Event</span></li><li><span>ถ้าไม่พร้อมให้บริการ ให้เปลี่ยนสถานะและแนะนำทรัพย์ใกล้เคียงแทน</span></li><li><span>Archive เมื่อเลิกใช้งาน ห้ามลบข้อมูลที่เคย Publish แบบถาวร</span></li></ol></article><article class="card guide-card"><span class="eyebrow">MERCHANDISING</span><h2>Hot Property และ Carousel</h2><ol class="step-list"><li><span>เลือกจาก Listing ที่ Publish และยังพร้อมให้บริการเท่านั้น</span></li><li><span>กำหนดลำดับ ช่วงเวลา และคำโปรยที่ไม่เกินข้อมูลจริง</span></li><li><span>Preview ทั้ง Desktop/Mobile และตรวจว่าการ์ดไม่ซ้ำเกินจำเป็น</span></li><li><span>นำออกเมื่อหมดช่วงเวลา หรือ Listing ไม่พร้อมให้บริการ</span></li></ol></article><article class="card guide-card"><span class="eyebrow">LOCATION</span><h2>POI และสถานที่ใกล้เคียง</h2><ol class="step-list"><li><span>เลือก POI จาก Master Data ไม่กรอกชื่อสถานีซ้ำเป็นข้อความอิสระ</span></li><li><span>ตรวจพิกัด Project/Property ก่อนคำนวณระยะทางใหม่</span></li><li><span>ระยะเส้นตรงต้องแสดงว่า “โดยประมาณ” ไม่ใช่เวลาเดินทาง</span></li><li><span>ใช้ Override เฉพาะเมื่อมีหลักฐานและให้ Audit บันทึกผู้แก้</span></li></ol></article></section><p class="callout">สิทธิ์สำคัญ: Agent ดูข้อมูลได้แต่สร้างหรือเผยแพร่ Listing ไม่ได้ ส่วน Manager/Back Office จัดการ Property/Listing ตามสิทธิ์ และ Admin จัดการผู้ใช้/บทบาทโดยไม่แตะ Code หรือ Database Schema</p>`;
  }

  function csvView() {
    return `${pageHead("BULK IMPORT", "คู่มือ Import CSV", "CSV ช่วยสร้างหรืออัปเดตหลายรายการ แต่ต้องผ่าน Validation, Preview และรายงานข้อผิดพลาดก่อนเขียนข้อมูลจริง")}<section class="grid-2"><article class="card"><h2>ขั้นตอนที่ปลอดภัย</h2><ol class="step-list"><li><span>ดาวน์โหลด Template เวอร์ชันล่าสุดจาก Back Office</span></li><li><span>เก็บ Header เดิมและใช้ค่าจาก Reference Sheet สำหรับ Type/Status/Area</span></li><li><span>ใช้ External ID ที่ไม่ซ้ำเพื่อแยก Create กับ Update</span></li><li><span>Upload แล้วตรวจ Preview: รายการใหม่ รายการแก้ และรายการผิด</span></li><li><span>แก้ Error ทั้งหมดก่อน Confirm Import</span></li><li><span>ดาวน์โหลด Result Report และสุ่มตรวจ Listing หลัง Import</span></li></ol></article><article class="card"><h2>ตัวอย่าง Column</h2><div class="code-sample">external_id,title_th,transaction_type,property_type,price_thb\n46-R-001,คอนโดตัวอย่าง,rent,condo,25000\n46-S-002,บ้านตัวอย่าง,sale,detached_house,8500000</div><p>ไฟล์จริงควรมี Data Dictionary, Required/Optional, รูปแบบวันที่ หน่วยพื้นที่ และรหัสอ้างอิงที่ชัดเจน</p><div class="callout">ห้ามใส่สูตร Macro หรือ Link รูปที่ไม่มีสิทธิ์ใช้ และห้ามให้ CSV ข้าม Server-side Validation/Authorization</div></article></section><div class="section-title"><div><h2>Error ที่ต้องรายงานเป็นรายแถว</h2></div></div><section class="grid-3"><article class="card"><h3>Reference ไม่พบ</h3><p>Property Type, Area, Agent หรือ POI ไม่มีใน Master Data</p></article><article class="card"><h3>รูปแบบไม่ถูกต้อง</h3><p>ราคา/พื้นที่ไม่ใช่ตัวเลข วันที่ไม่ตรง format หรือค่าที่บังคับว่าง</p></article><article class="card"><h3>ข้อมูลซ้ำ/ขัดแย้ง</h3><p>External ID ซ้ำ หรือพยายามเปลี่ยนข้อมูลที่ Workflow ไม่อนุญาต</p></article></section>`;
  }

  function contentView() {
    return `${pageHead("CONTENT & SEO", "คู่มือบทความและ SEO", "เนื้อหาต้องช่วยผู้ค้นหาจริง มีเจ้าของข้อมูล และไม่สร้างหน้า Filter จำนวนมากเพื่อหวังอันดับโดยไม่มีคุณค่าเฉพาะ")}<section class="grid-2"><article class="card guide-card"><h2>บทความหนึ่งชิ้นต้องมี</h2><ul><li>หัวข้อและ Search Intent ที่ชัดเจน</li><li>Slug, SEO title และ Meta description</li><li>บทนำ เนื้อหาหลัก และสรุป/Next step</li><li>รูปปกที่มีสิทธิ์ใช้ พร้อม Alt text</li><li>ผู้เขียน/ผู้ตรวจ วันที่เผยแพร่ และวันที่ทบทวน</li><li>Internal links ไปยัง Area Guide, Collection หรือ Listing ที่เกี่ยวข้อง</li><li>ฉบับภาษาไทย/อังกฤษเมื่ออยู่ในขอบเขตที่อนุมัติ</li></ul></article><article class="card guide-card"><h2>Area / POI Landing Page</h2><ul><li>ข้อมูลทำเลที่มีประโยชน์และตรวจสอบได้</li><li>ประเภททรัพย์และช่วงราคาจากข้อมูลในระบบ ไม่แต่งตัวเลข</li><li>POI/สถานีที่สัมพันธ์ด้วย Master Data</li><li>Listing ที่พร้อมให้บริการและ Filter ที่ใช้งานได้</li><li>Canonical และ Index policy ที่ทีม SEO อนุมัติ</li><li>ไม่อ้างเวลาเดินหรือเขตโรงเรียน หากยังไม่มีแหล่งข้อมูลรองรับ</li></ul></article></section><p class="callout">ก่อน Publish: ตรวจข้อเท็จจริง ลิขสิทธิ์ภาพ ข้อมูลส่วนบุคคล ลิงก์เสีย และ Preview บนมือถือทุกครั้ง</p>`;
  }

  function costsView() {
    const rows = [
      ["Domain และ DNS", "รายปี", "ต้องมี", "ชื่อ Domain, ผู้ถือครอง, Auto-renew"],
      ["Web/API Hosting", "รายเดือน/ตามใช้", "ต้องมี", "Traffic, Region, Support, Scaling"],
      ["PostgreSQL Database", "รายเดือน/ตามใช้", "ต้องมี", "Backup, PITR, Storage, Region"],
      ["Object Storage + CDN", "ตามพื้นที่/Traffic", "ต้องมี", "รูป Property, Versioning, Egress"],
      ["Business Email", "ต่อบัญชี/เดือน", "ต้องมี", "จำนวนบัญชี, Admin, Recovery"],
      ["Email Delivery", "ตามจำนวนส่ง", "อาจต้องมี", "Inquiry notifications, Domain verification"],
      ["Search Engine", "ฟรีหรือรายเดือน", "ประเมิน", "Typesense hosting, Index size, Backup"],
      ["Map / Tile Provider", "ฟรีตามเงื่อนไขหรือจ่าย", "ประเมิน", "Usage policy, Quota, Attribution"],
      ["Analytics / Consent", "ฟรีหรือรายเดือน", "ประเมิน", "PDPA, Cookie categories, Retention"],
      ["Monitoring / Error Tracking", "ฟรีหรือรายเดือน", "ควรมี", "Alert channel, Retention, On-call owner"]
    ];
    return `${pageHead("OPERATING COST", "บัญชี Provider และค่าใช้จ่าย", "หน้านี้แสดงหมวดที่ต้องเตรียม ไม่ใช่ราคาปัจจุบันหรือการอนุมัติซื้อ ต้องขอใบเสนอราคาและยืนยันเจ้าของบัญชีก่อนเลือก Provider")}<section class="card"><table class="cost-table"><thead><tr><th>รายการ</th><th>รูปแบบค่าใช้จ่าย</th><th>ระดับความจำเป็น</th><th>สิ่งที่ต้องตัดสินใจ</th></tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></section><div class="section-title"><div><h2>กฎการถือครองบัญชี</h2></div></div><section class="grid-3"><article class="card"><h3>บริษัทเป็นเจ้าของ</h3><p>Domain, Cloud, Email และ Analytics ควรสมัครด้วยอีเมลบริษัท ไม่ผูกกับบัญชีส่วนตัวของผู้พัฒนา</p></article><article class="card"><h3>มีผู้ดูแลสำรอง</h3><p>กำหนด Primary/Backup admin, MFA, Recovery และขั้นตอนเมื่อบุคลากรเปลี่ยน</p></article><article class="card"><h3>ตรวจบิลและวันหมดอายุ</h3><p>บันทึก Billing owner, Budget alert, รอบต่ออายุ และวิธี Export ข้อมูลก่อนย้าย Provider</p></article></section>`;
  }

  function launchView() { return `${pageHead("GO-LIVE READINESS", "Launch Checklist", "รายการขั้นต่ำก่อนรับผู้เข้าชมและข้อมูลติดต่อจริง รายการสำคัญต้องผ่านและมีผู้รับผิดชอบ ไม่ใช่เพียงตรวจด้วยสายตา")}${checklist(launchItems, "launch")}`; }

  function roadmapView() {
    const phases = [
      ["ตอนนี้", ["ยืนยัน SRS/Architecture", "Review Full Prototype", "Review Project Guide", "เก็บ Business Inputs"]],
      ["MVP Build", ["Public Website", "Back Office", "Property/Listing", "Search & SEO", "Inquiry", "Audit", "CSV Import"]],
      ["Private Beta", ["ใส่ข้อมูลจริง", "ฝึก Manager/Admin", "ทดสอบ Backup/Restore", "เก็บ Feedback", "ปรับ Operations"]],
      ["Public Launch", ["Domain/DNS", "Legal/Consent", "Analytics", "SEO release", "Monitoring", "Support owner"]],
      ["Phase 2", ["Map boundary search", "Commute routing", "Saved Search alerts", "Market valuation", "AI assistance"]]
    ];
    return `${pageHead("DELIVERY PLAN", "Roadmap จาก Prototype ถึง Production", "ลำดับนี้ช่วยแยกสิ่งที่ต้องยืนยันก่อนพัฒนา สิ่งที่จำเป็นต่อ MVP และแนวคิดที่ควรรอข้อมูลหลังใช้งานจริง")}<section class="roadmap">${phases.map(([phase, items]) => `<div class="roadmap-row"><div class="roadmap-phase">${phase}</div><div class="roadmap-items">${items.map(x => `<span class="tag">${x}</span>`).join("")}</div></div>`).join("")}</section><div class="section-title"><div><h2>Deployment ที่ตั้งใจไว้</h2></div></div><section class="grid-3"><article class="card"><span class="eyebrow">MAIN</span><h3>Production</h3><p>Release line สำหรับระบบจริง ต้องผ่าน Review และ Quality Gates ก่อน Deploy</p></article><article class="card"><span class="eyebrow">DEMO</span><h3>Prototype</h3><p>พื้นที่นำเสนอ UI และ Feature ด้วยข้อมูล Demo แยกจาก Production Data</p></article><article class="card"><span class="eyebrow">GUIDE APP</span><h3>Internal Guide</h3><p>อยู่ใน repository เดียวกับระบบ แต่ Deploy เป็น URL/สิทธิ์แยก และอัปเดตตาม Workflow จริง</p></article></section>`;
  }

  const views = { overview: overviewView, decisions: decisionsView, inputs: inputsView, backoffice: backofficeView, csv: csvView, content: contentView, costs: costsView, launch: launchView, roadmap: roadmapView };

  function currentView() { const id = location.hash.replace(/^#\/?/, ""); return views[id] ? id : "overview"; }

  function render() {
    const view = currentView();
    main.innerHTML = views[view]();
    document.querySelectorAll("[data-view-link]").forEach(el => el.classList.toggle("active", el.dataset.viewLink === view));
    document.title = `46 Real Estate — ${navItems.find(x => x[0] === view)?.[2] || "Project Guide"}`;
    bindDynamicEvents();
    closeMenu();
    main.focus({ preventScroll: true });
  }

  function bindDynamicEvents() {
    document.querySelectorAll("[data-status-for]").forEach(select => select.addEventListener("change", () => {
      setStatus(select.dataset.statusFor, select.value);
      select.dataset.status = select.value;
      const article = select.closest("[data-entry]");
      article.dataset.status = select.value;
      article.querySelector("[data-check]").checked = ["approved","done"].includes(select.value);
      showToast("อัปเดตสถานะแล้ว");
    }));
    document.querySelectorAll("[data-check]").forEach(box => box.addEventListener("change", () => {
      const value = box.checked ? "done" : "pending";
      setStatus(box.dataset.check, value);
      const select = box.closest("[data-entry]").querySelector("[data-status-for]");
      select.value = value;
      select.dispatchEvent(new Event("change"));
    }));
    document.querySelectorAll("[data-list-search], [data-list-status], [data-list-category]").forEach(control => control.addEventListener("input", applyFilters));
  }

  function applyFilters(event) {
    const key = event.currentTarget.dataset.listSearch || event.currentTarget.dataset.listStatus || event.currentTarget.dataset.listCategory;
    const list = document.querySelector(`[data-list="${key}"]`);
    const search = document.querySelector(`[data-list-search="${key}"]`)?.value.toLowerCase() || "";
    const status = document.querySelector(`[data-list-status="${key}"]`)?.value || "all";
    const category = document.querySelector(`[data-list-category="${key}"]`)?.value || "all";
    let visible = 0;
    list.querySelectorAll("[data-entry]").forEach(row => {
      const show = row.dataset.title.toLowerCase().includes(search) && (status === "all" || row.dataset.status === status) && (category === "all" || row.dataset.category === category);
      row.hidden = !show;
      if (show) visible++;
    });
    document.querySelector(`[data-empty="${key}"]`).hidden = visible !== 0;
  }

  function navigate(view) { location.hash = `#/${view}`; }
  function closeMenu() { document.body.classList.remove("menu-open"); document.querySelector("#mobile-scrim").hidden = true; document.querySelector("#menu-button").setAttribute("aria-expanded", "false"); }
  function showToast(message) { const toast = document.querySelector("#toast"); toast.textContent = message; toast.classList.add("show"); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200); }
  function escapeHtml(value) { return value.replace(/[&<>"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char])); }

  document.addEventListener("click", event => {
    const link = event.target.closest("[data-view-link]");
    if (link) { event.preventDefault(); navigate(link.dataset.viewLink); }
  });
  document.querySelector("#menu-button").addEventListener("click", () => {
    const open = document.body.classList.toggle("menu-open");
    document.querySelector("#mobile-scrim").hidden = !open;
    document.querySelector("#menu-button").setAttribute("aria-expanded", String(open));
  });
  document.querySelector("#mobile-scrim").addEventListener("click", closeMenu);
  document.querySelector("#print-button").addEventListener("click", () => window.print());
  document.querySelector("#export-button").addEventListener("click", () => {
    const payload = { project: "46 Real Estate", exportedAt: new Date().toISOString(), statuses: state.items };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const anchor = Object.assign(document.createElement("a"), { href: url, download: `46-real-estate-guide-${new Date().toISOString().slice(0,10)}.json` });
    anchor.click();
    URL.revokeObjectURL(url);
    showToast("Export สถานะเป็น JSON แล้ว");
  });
  window.addEventListener("hashchange", render);
  renderNav();
  render();
})();
