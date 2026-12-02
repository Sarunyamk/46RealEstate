(function () {
  const data = window.PROTOTYPE_DATA;
  const state = window.PrototypeState;
  const app = document.getElementById("app");
  const modal = document.getElementById("app-modal");
  const modalContent = document.getElementById("modal-content");
  const routePanel = document.getElementById("route-panel");
  const routePanelContent = document.getElementById("route-panel-content");
  const panelScrim = document.getElementById("panel-scrim");
  let observer;
  let mapInstance;

  function currentRoute() {
    return (location.hash.slice(1) || "/home").split("?")[0];
  }

  function render() {
    const route = currentRoute();
    let html;
    let title = "46 Real Estate — Demo Prototype";

    if (route === "/home" || route === "/") html = window.PublicViews.home();
    else if (route === "/search") html = window.PublicViews.search();
    else if (route.startsWith("/property/")) html = window.PublicViews.property(route.split("/").pop());
    else if (route === "/compare") html = window.PublicViews.compare();
    else if (route.startsWith("/collection/")) html = window.PublicViews.collection(route.split("/").pop());
    else if (route === "/portfolio") html = window.PublicViews.portfolio();
    else if (route === "/article") html = window.PublicViews.article();
    else if (route === "/contact") html = window.PublicViews.contact();
    else if (route === "/admin") { html = window.AdminViews.dashboard(); title = "Dashboard — 46 Backoffice Demo"; }
    else if (route === "/admin/properties") { html = window.AdminViews.properties(); title = "Properties — 46 Backoffice Demo"; }
    else if (route.startsWith("/admin/property/")) { html = window.AdminViews.propertyEditor(route.split("/").pop()); title = "Property Editor — 46 Backoffice Demo"; }
    else if (route === "/admin/schema") { html = window.AdminViews.schema(); title = "Property Schema — 46 Backoffice Demo"; }
    else if (route === "/admin/locations") { html = window.AdminViews.locations(); title = "Location & POI — 46 Backoffice Demo"; }
    else if (route === "/admin/collections") { html = window.AdminViews.collections(); title = "Discovery Collections — 46 Backoffice Demo"; }
    else if (route === "/admin/hot") { html = window.AdminViews.hot(); title = "Hot Property — 46 Backoffice Demo"; }
    else if (route === "/admin/import") { html = window.AdminViews.importCsv(); title = "CSV Import — 46 Backoffice Demo"; }
    else if (route === "/admin/content") { html = window.AdminViews.content(); title = "Content Editor — 46 Backoffice Demo"; }
    else if (route === "/admin/users") { html = window.AdminViews.users(); title = "Users & Roles — 46 Backoffice Demo"; }
    else if (route === "/admin/inquiries") { html = window.AdminViews.inquiries(); title = "Inquiry Inbox — 46 Backoffice Demo"; }
    else html = window.PublicViews.notFound();

    if (mapInstance) { mapInstance.remove(); mapInstance = null; }
    app.innerHTML = html;
    document.title = title;
    closeRoutePanel();
    window.scrollTo({ top: 0, behavior: "instant" });
    initReveals();
    initMap();
  }

  function initReveals() {
    if (observer) observer.disconnect();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
      return;
    }
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); } });
    }, { threshold: .12 });
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
  }

  function initMap() {
    const mapEl = document.getElementById("property-map");
    if (!mapEl) return;
    if (!window.L) {
      mapEl.innerHTML = '<div class="empty-state"><strong>Map preview unavailable</strong><p class="fineprint">Leaflet CDN ไม่สามารถโหลดได้</p></div>';
      return;
    }
    const lat = Number(mapEl.dataset.lat);
    const lng = Number(mapEl.dataset.lng);
    mapInstance = L.map(mapEl, { scrollWheelZoom: false }).setView([lat, lng], 14);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(mapInstance);
    L.circle([lat, lng], { radius: 360, color: "#a8762e", weight: 2, fillColor: "#d9b77b", fillOpacity: .25 }).addTo(mapInstance).bindPopup("ตำแหน่งโดยประมาณ · Demo");
  }

  function buildRoutePanel() {
    const group = (title, routes) => `<div class="route-group"><h3>${title}</h3>${routes.map(([label, href]) => `<a class="route-link" href="${href}"><span>${label}</span><small>เปิดหน้า</small></a>`).join("")}</div>`;
    routePanelContent.innerHTML = group("Public website", data.routes.public) + group("Backoffice", data.routes.backoffice);
  }

  function openRoutePanel() {
    routePanel.classList.add("is-open");
    routePanel.setAttribute("aria-hidden", "false");
    document.getElementById("route-menu-toggle").setAttribute("aria-expanded", "true");
    panelScrim.hidden = false;
  }

  function closeRoutePanel() {
    routePanel.classList.remove("is-open");
    routePanel.setAttribute("aria-hidden", "true");
    document.getElementById("route-menu-toggle").setAttribute("aria-expanded", "false");
    panelScrim.hidden = true;
  }

  function openModal(content) {
    modalContent.innerHTML = `<div class="modal__body">${content}</div>`;
    if (typeof modal.showModal === "function") modal.showModal();
    document.body.classList.add("modal-open");
  }

  function closeModal() {
    if (modal.open) modal.close();
    document.body.classList.remove("modal-open");
  }

  function toast(title, message = "การทำงานนี้เป็นเพียง Simulation ใน Prototype") {
    const region = document.getElementById("toast-region");
    const node = document.createElement("div");
    node.className = "toast";
    node.innerHTML = `<strong>${title}</strong><span>${message}</span>`;
    region.appendChild(node);
    window.setTimeout(() => node.remove(), 3800);
  }

  function inquiryModal(propertyId) {
    const p = data.properties.find((item) => item.id === propertyId);
    openModal(`<span class="eyebrow">Request a callback</span><h2>ให้ทีมงานติดต่อกลับ</h2><p class="muted">${p ? `เกี่ยวกับ ${p.titleTh}` : "แบบฟอร์มติดต่อ"}</p><form data-action="modal-inquiry"><div class="form-grid"><div class="form-field"><label for="modal-name">ชื่อ <span class="required">*</span></label><input class="input" id="modal-name" required /></div><div class="form-field"><label for="modal-phone">เบอร์โทร <span class="required">*</span></label><input class="input" id="modal-phone" inputmode="tel" required /></div><div class="form-field form-field--wide"><label for="modal-message">รายละเอียดเพิ่มเติม</label><textarea class="textarea" id="modal-message">${p ? `สนใจ ${p.code}` : ""}</textarea></div><div class="form-field form-field--wide"><label class="consent-row"><input type="checkbox" required /> <span>รับทราบ Privacy Notice สำหรับการติดต่อกลับ</span></label></div><div class="form-field form-field--wide"><button class="button button--navy button--block" type="submit">ส่งข้อมูล</button></div></div></form><div class="mini-note">แบบฟอร์มนี้ไม่ใช่การจอง และไม่มี Agent notification ใน Prototype</div>`);
  }

  function schemaModal() {
    openModal(`<span class="eyebrow">Dynamic attribute</span><h2>เพิ่มหัวข้อสำหรับ Property Type</h2><form data-action="modal-schema"><div class="form-grid"><div class="form-field"><label>Label ภาษาไทย</label><input class="input" value="รูปแบบส่วนกลาง" required /></div><div class="form-field"><label>Label English</label><input class="input" value="Common area type" required /></div><div class="form-field"><label>Stable key</label><input class="input" value="common_area_type" required /></div><div class="form-field"><label>Data type</label><select class="select"><option>Text</option><option>Select</option><option>Number</option><option>Checkbox</option></select></div><div class="form-field"><label>Property types</label><select class="select"><option>คอนโด</option><option>บ้านเดี่ยว</option></select></div><div class="form-field"><label>Behavior</label><select class="select"><option>Visible + Comparable</option><option>Visible + Filterable</option></select></div><div class="form-field form-field--wide"><label class="checkbox-row"><input type="checkbox" checked /> Required สำหรับประเภทที่เลือก</label></div><div class="form-field form-field--wide"><button class="button button--navy button--block" type="submit">เพิ่ม Attribute Definition</button></div></div></form><div class="mini-note">การเพิ่มหัวข้อนี้ไม่สร้าง Database column และไม่เปลี่ยน Business Workflow</div>`);
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;

    if (action === "mobile-menu") document.getElementById("primary-nav")?.classList.toggle("is-open");
    if (action === "toggle-lang") { state.lang = state.lang === "TH" ? "EN" : "TH"; toast(`Language: ${state.lang}`, "Prototype แสดงตัวอย่าง locale switch; เนื้อหาจริงต้องมีคำแปลที่อนุมัติ"); render(); }
    if (action === "favorite") {
      const id = button.dataset.id;
      state.favorites.has(id) ? state.favorites.delete(id) : state.favorites.add(id);
      localStorage.setItem("46-demo-favorites", JSON.stringify([...state.favorites]));
      toast(state.favorites.has(id) ? "บันทึกในรายการโปรดแล้ว" : "นำออกจากรายการโปรดแล้ว", "ข้อมูลเก็บใน Browser เท่านั้น เพราะ Public ไม่มีบัญชี");
      render();
    }
    if (action === "reset-filters") { state.filters = { transaction: "ทั้งหมด", type: "ทั้งหมด", district: "ทั้งหมด", min: "", max: "", bedrooms: "ทั้งหมด", areaMin: "", furnishing: "ทั้งหมด", pet: "ทั้งหมด", nearby: "ทั้งหมด", sort: "recommended", query: "" }; render(); }
    if (action === "toggle-filter") button.closest(".filter-panel")?.classList.toggle("is-open");
    if (action === "open-inquiry") inquiryModal(button.dataset.property);
    if (action === "line-demo") toast("เปิด LINE Official Demo", `Production จะใช้ LINE OA จริงของบริษัท: ${data.company.line}`);
    if (action === "share") { navigator.clipboard?.writeText(location.href); toast("คัดลอกลิงก์แล้ว", "URL ของ Listing สามารถแชร์และเปิดกลับมาที่หน้าเดิมได้"); }
    if (action === "gallery") {
      const route = currentRoute();
      const p = data.properties.find((item) => route.endsWith(item.id));
      if (p) openModal(`<span class="eyebrow">Gallery demo</span><h2>${p.titleTh}</h2><div style="display:grid;gap:12px">${p.images.map((src, i) => `<img src="${src}" alt="ภาพสาธิต ${i + 1}" style="border-radius:10px" />`).join("")}</div>`);
    }
    if (action === "remove-compare") { state.compare.delete(button.dataset.id); toast("นำออกจากการเปรียบเทียบแล้ว"); render(); }
    if (action === "row-menu") toast("เปิดเมนูจัดการ", "สิทธิ์ของคำสั่งจริงจะตรวจซ้ำที่ NestJS API");
    if (action === "notify") toast("ไม่มี Agent notification ใน MVP", "ปุ่มนี้แสดงเพียง System alerts สำหรับงานเผยแพร่");
    if (action === "simulate-media") toast("เริ่ม Media Import job", "Worker จะคัดลอกจาก Drive ไป Managed Storage และรายงานสถานะกลับมา");
    if (["save-draft", "publish-demo", "save-content", "publish-content", "save-hot"].includes(action)) toast(action.includes("publish") ? "ส่งคำสั่ง Publish แล้ว" : "บันทึก Draft แล้ว", "Prototype จำลอง Validation, Authorization, Audit และ Revalidation");
    if (action === "add-listing") toast("เพิ่ม Listing tab", "Property เดียวมี Listing ขาย เช่า และเซ้งแยกกันได้");
    if (action === "preview-public") location.hash = button.dataset.id === "home" ? "#/home" : `#/property/${button.dataset.id}`;
    if (action === "audit-demo") openModal(`<span class="eyebrow">Audit history</span><h2>การเปลี่ยนแปลงล่าสุด</h2><div class="activity-list"><div class="activity-item"><span class="activity-icon">✎</span><div><strong>Admin Demo แก้ราคาเช่า</strong><span>65,000 → 68,000 · 2 ธ.ค. 2569 10:42</span></div></div><div class="activity-item"><span class="activity-icon">✓</span><div><strong>Manager Demo Publish Listing</strong><span>TH/EN gate passed · 1 ธ.ค. 2569 16:05</span></div></div></div>`);
    if (action === "open-schema-modal") schemaModal();
    if (action === "schema-history") toast("เปิด Version history", "Definition ที่ใช้งานแล้วต้อง Deprecate แทนการเปลี่ยน Data Type โดยตรง");
    if (["add-poi", "edit-poi", "import-poi"].includes(action)) toast("เปิดตัวจัดการ POI", "เก็บ Stable code, TH/EN, Category, Coordinate, Source และ Verification date");
    if (action === "recalculate-nearby") toast("สร้าง Nearby recalculation job", "ระบบคำนวณ Approximate Distance ใหม่จาก Project/Property coordinate และบันทึก freshness");
    if (["add-collection", "edit-collection", "collection-order"].includes(action)) toast("เปิด Discovery Collection editor", "Preview กฎและผล Published + Available ก่อน Publish");
    if (action === "add-hot") toast("เลือก Published Listing", "เฉพาะ Available Listing เท่านั้นที่เพิ่มเข้า Hot Property ได้");
    if (action === "move-hot") {
      const index = state.hotOrder.indexOf(button.dataset.id);
      const next = button.dataset.direction === "up" ? index - 1 : index + 1;
      if (next >= 0 && next < state.hotOrder.length) [state.hotOrder[index], state.hotOrder[next]] = [state.hotOrder[next], state.hotOrder[index]];
      render();
    }
    if (action === "import-next") { state.importStep = Math.min(4, state.importStep + 1); render(); }
    if (action === "import-reset") { state.importStep = 1; render(); }
    if (["download-template", "download-errors"].includes(action)) toast(action === "download-template" ? "เตรียม CSV Template v1" : "เตรียม Error report", "Prototype ไม่ดาวน์โหลดไฟล์จริง");
    if (action === "reactivate-user") toast("Reactivate Agent Demo 03", "Production ต้องบันทึกเหตุผลและ Audit Event ก่อนเปิดใช้งาน");
    if (action === "invite-user") toast("เปิด Internal invitation", "ไม่มี Public signup; Invitation link ใช้ได้ครั้งเดียวและมีวันหมดอายุ");
    if (action === "select-inquiry") toast(`เลือก Inquiry ${button.dataset.id}`, "หน้ารายละเอียดตัวอย่างแสดง Inquiry แรกเพื่อคง Prototype ให้เบา");
    if (action === "scroll-section") document.getElementById(button.dataset.target)?.scrollIntoView({ behavior: "smooth" });
  });

  document.addEventListener("change", (event) => {
    const target = event.target;
    if (target.matches("[data-filter]")) { state.filters[target.dataset.filter] = target.value; render(); }
    if (target.matches('[data-action="compare"]')) {
      const id = target.dataset.id;
      if (target.checked && state.compare.size >= 4) { target.checked = false; toast("เปรียบเทียบได้สูงสุด 4 รายการ"); return; }
      target.checked ? state.compare.add(id) : state.compare.delete(id);
      toast(`รายการเปรียบเทียบ: ${state.compare.size}`, "เปิดหน้า Compare เพื่อดูรายละเอียดแบบตาราง");
    }
    if (target.matches('[data-filter-check="pet"]')) { state.filters.pet = target.checked ? "อนุญาต" : "ทั้งหมด"; render(); }
    if (target.matches('[data-action="inquiry-status"]')) { state.inboxStatus[target.dataset.id] = target.value; toast(`เปลี่ยนสถานะเป็น ${target.value}`, "บันทึก Audit Event โดยไม่มี Assignment หรือ Pipeline"); }
  });

  document.addEventListener("submit", (event) => {
    const form = event.target;
    const action = form.dataset.action;
    if (!action) return;
    event.preventDefault();
    if (action === "hero-search") {
      const formData = new FormData(form);
      state.filters.transaction = formData.get("transaction") || "ทั้งหมด";
      state.filters.type = formData.get("type") || "ทั้งหมด";
      state.filters.query = formData.get("query") || "";
      location.hash = "#/search";
    }
    if (action === "submit-inquiry" || action === "modal-inquiry") {
      closeModal();
      form.reset();
      toast("รับข้อมูลแล้ว — Demo", "Production จะสร้าง Inquiry สถานะ New และไม่ส่ง Agent notification อัตโนมัติ");
    }
    if (action === "modal-schema") { closeModal(); toast("เพิ่ม Dynamic Attribute แล้ว — Demo", "UI editor จะสร้าง field จาก Definition โดยไม่แก้ Database schema"); }
  });

  document.getElementById("ownership-toggle").addEventListener("click", (event) => {
    const on = document.body.classList.toggle("ownership-on");
    event.currentTarget.setAttribute("aria-pressed", String(on));
    toast(on ? "เปิด Content Ownership Overlay" : "ปิด Content Ownership Overlay", on ? "BO = Backoffice · SYSTEM = ระบบ · CODE = Source · PENDING = รอยืนยัน" : "กลับสู่มุมมองปกติ");
  });
  document.getElementById("route-menu-toggle").addEventListener("click", openRoutePanel);
  document.getElementById("route-panel-close").addEventListener("click", closeRoutePanel);
  panelScrim.addEventListener("click", closeRoutePanel);
  modal.addEventListener("click", (event) => { if (event.target === modal || event.target.closest("[data-close-modal]")) closeModal(); });
  modal.addEventListener("close", () => document.body.classList.remove("modal-open"));
  window.addEventListener("hashchange", render);

  buildRoutePanel();
  if (!location.hash) location.hash = "#/home";
  else render();
})();
