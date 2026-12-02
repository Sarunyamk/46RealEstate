(function () {
  const data = window.PROTOTYPE_DATA;
  const savedFavorites = JSON.parse(localStorage.getItem("46-demo-favorites") || "[]");

  window.PrototypeState = {
    lang: "TH",
    favorites: new Set(savedFavorites),
    compare: new Set(["noble-river-1801", "sathorn-heritage-2804", "bangna-logistics-land"]),
    filters: { transaction: "ทั้งหมด", type: "ทั้งหมด", district: "ทั้งหมด", min: "", max: "", bedrooms: "ทั้งหมด", bathrooms: "ทั้งหมด", areaMin: "", furnishing: "ทั้งหมด", pet: "ทั้งหมด", nearby: "ทั้งหมด", moveIn: "ทั้งหมด", amenity: "ทั้งหมด", sort: "recommended", query: "", page: "1" },
    demoState: "default",
    reducedMotion: false,
    carouselIndex: 0,
    selectedInquiry: "inq-001",
    contentSection: "home",
    adminPropertyQuery: "",
    adminPropertyStatus: "ทั้งหมด",
    adminPropertyType: "ทั้งหมด",
    adminPropertyAssignee: "ทั้งหมด",
    selectedProperties: new Set(),
    archivedProperties: new Set(),
    importStep: 1,
    hotOrder: data.properties.filter((p) => p.hot).map((p) => p.id),
    inboxStatus: { "inq-001": "New", "inq-002": "Contacted", "inq-003": "New", "inq-004": "Closed" },
  };

  const icons = {
    home: "⌂",
    search: "⌕",
    building: "▦",
    schema: "◇",
    hot: "✦",
    import: "⇣",
    content: "▤",
    users: "◎",
    inbox: "✉",
    dashboard: "◫",
    location: "⌾",
    collections: "▥",
  };

  function publicHeader(active = "") {
    const english = window.PrototypeState.lang === "EN";
    const links = [
      ["home", english ? "Home" : "หน้าหลัก", "#/home"],
      ["search", english ? "Properties" : "ค้นหาทรัพย์", "#/search"],
      ["portfolio", english ? "Company" : "บริษัท", "#/about"],
      ["article", english ? "Insights" : "บทความ", "#/content"],
      ["contact", english ? "Contact" : "ติดต่อเรา", "#/contact"],
    ];
    return `
      <header class="site-header" data-owner="CODE">
        <div class="container site-header__inner">
          ${brand()}
          <nav class="primary-nav" id="primary-nav" aria-label="เมนูหลัก">
            ${links.map(([key, label, href]) => `<a href="${href}" ${active === key ? 'aria-current="page"' : ""}>${label}</a>`).join("")}
          </nav>
          <div class="header-actions">
            <button class="icon-button lang-button" type="button" data-action="toggle-lang" aria-label="เปลี่ยนภาษา">${window.PrototypeState.lang}</button>
            <a class="button button--gold" href="#/contact">${english ? "List with us" : "ฝากทรัพย์กับเรา"}</a>
            <button class="icon-button menu-button" type="button" data-action="mobile-menu" aria-label="เปิดเมนู">≡</button>
          </div>
        </div>
      </header>`;
  }

  function brand() {
    return `<a class="brand" href="#/home" aria-label="46 Real Estate หน้าหลัก">
      <span class="brand__mark">46</span>
      <span class="brand__text"><strong>46 Real Estate</strong><small>Property Advisory & Brokerage</small></span>
    </a>`;
  }

  function footer() {
    const english = window.PrototypeState.lang === "EN";
    return `<footer class="site-footer" data-owner="BO">
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">${brand()}<p>${english ? "A review prototype for the company portfolio and property discovery experience. All content is demo data." : "พื้นที่สาธิตสำหรับยืนยันประสบการณ์เว็บไซต์บริษัทและระบบค้นหาอสังหาริมทรัพย์ ข้อมูลทั้งหมดเป็น Demo"}</p></div>
          <div class="footer-column"><h3>EXPLORE</h3><a href="#/search">${english ? "Find a property" : "ค้นหาทรัพย์"}</a><a href="#/portfolio">${english ? "Portfolio" : "ผลงาน"}</a><a href="#/content">${english ? "Insights" : "บทความ"}</a></div>
          <div class="footer-column"><h3>SERVICES</h3><a href="#/services">${english ? "Buy & sell" : "ซื้อและขาย"}</a><a href="#/services">${english ? "Rent" : "เช่า"}</a><a href="#/contact">${english ? "Transfer & investment" : "เซ้งและลงทุน"}</a></div>
          <div class="footer-column" data-owner="PENDING"><h3>CONTACT — DEMO</h3><a href="#/contact">${data.company.phone}</a><a href="#/contact">${data.company.email}</a><a href="#/contact">LINE ${data.company.line}</a></div>
        </div>
        <div class="footer-bottom"><span>© 46 Real Estate — Interactive Prototype</span><span>${english ? "Demo data · No booking · No real transactions" : "ข้อมูลสมมติ · No booking · No real transactions"}</span><span><a href="#/legal/privacy">Privacy</a> · <a href="#/legal/cookies">Cookies</a> · <a href="#/legal/terms">Terms</a></span></div>
      </div>
    </footer>`;
  }

  function propertyCard(p) {
    const state = window.PrototypeState;
    const isFavorite = state.favorites.has(p.id);
    const inCompare = state.compare.has(p.id);
    const nearest = (p.nearby || []).slice().sort((a, b) => a.distance - b.distance)[0];
    return `<article class="property-card reveal" data-property-id="${p.id}" data-owner="BO">
      <div class="property-card__media">
        <a href="#/property/${p.id}" aria-label="ดู ${p.titleTh}"><img src="${p.image}" alt="ภาพสาธิต ${p.titleTh}" loading="lazy" /></a>
        <div class="property-card__badges">${p.hot ? '<span class="badge badge--gold">HOT PROPERTY</span>' : ""}${!p.available ? '<span class="badge badge--closed">ปิดประกาศ</span>' : `<span class="badge">${p.transaction.join(" · ")}</span>`}</div>
        <button class="favorite-button ${isFavorite ? "is-active" : ""}" type="button" data-action="favorite" data-id="${p.id}" aria-label="บันทึกทรัพย์" aria-pressed="${isFavorite}">${isFavorite ? "♥" : "♡"}</button>
      </div>
      <div class="property-card__body">
        <div class="property-card__location">${p.type} · ${p.location}</div>
        <h3><a href="#/property/${p.id}">${p.titleTh}</a></h3>
        <div class="property-card__price">${p.priceLabel}</div>
        <ul class="property-facts">${p.beds ? `<li>${p.beds} ห้องนอน</li>` : ""}${p.baths ? `<li>${p.baths} ห้องน้ำ</li>` : ""}<li>${p.area.toLocaleString()} ตร.ม.</li><li>${p.floor}</li></ul>
        ${nearest ? `<div class="property-nearby" data-owner="SYSTEM"><span>⌾</span><span>${nearest.name} · ประมาณ ${formatDistance(nearest.distance)}</span></div>` : ""}
        <div class="property-card__footer">
          <label class="compare-check"><input type="checkbox" data-action="compare" data-id="${p.id}" ${inCompare ? "checked" : ""} /> เปรียบเทียบ</label>
          <a class="button button--ghost button--small" href="#/property/${p.id}">ดูรายละเอียด</a>
        </div>
      </div>
    </article>`;
  }

  function statePanel(kind, retryAction = "reset-demo-state") {
    const copy = {
      loading: ["กำลังโหลดข้อมูล", "กำลังเตรียมข้อมูลสาธิตจาก Public projection"],
      empty: ["ยังไม่มีข้อมูลในมุมมองนี้", "ลองเปลี่ยนตัวกรองหรือกลับสู่ Default state"],
      error: ["โหลดข้อมูลไม่สำเร็จ", "นี่คือ representative error state โดยข้อมูลจริงยังไม่สูญหาย"],
      closed: ["รายการนี้ไม่พร้อมให้บริการ", "URL ยังคงเปิดได้และระบบควรเสนอทางเลือกที่เกี่ยวข้อง"],
      permission: ["ไม่มีสิทธิ์เข้าถึงส่วนนี้", "Back Office ตรวจ capability ทั้งที่ UI และ API"],
    };
    const [title, message] = copy[kind] || copy.empty;
    return `<section class="state-panel state-panel--${kind}" role="${kind === "error" ? "alert" : "status"}"><div class="state-panel__icon">${kind === "loading" ? '<span class="spinner"></span>' : kind === "error" ? "!" : kind === "permission" ? "×" : "46"}</div><h2>${title}</h2><p>${message}</p>${kind !== "loading" ? `<button class="button button--navy" data-action="${retryAction}">กลับสู่ Default</button>` : ""}</section>`;
  }

  function adminShell(active, title, subtitle, content, actions = "") {
    const nav = [
      ["dashboard", "Dashboard", "#/admin", "dashboard"],
      ["properties", "Properties", "#/admin/properties", "building"],
      ["schema", "Property Schema", "#/admin/schema", "schema"],
      ["locations", "Location & POI", "#/admin/locations", "location"],
      ["collections", "Collections", "#/admin/collections", "collections"],
      ["hot", "Hot Property", "#/admin/hot", "hot"],
      ["import", "CSV Import", "#/admin/import", "import"],
      ["content", "Content", "#/admin/content", "content"],
      ["users", "Users & Roles", "#/admin/users", "users"],
      ["inquiries", "Inquiries", "#/admin/inquiries", "inbox"],
    ];
    return `<div class="admin-shell">
      <aside class="admin-sidebar" data-owner="CODE">
        ${brand()}
        <nav class="admin-nav" aria-label="เมนู Backoffice">
          <div class="admin-nav__label">Workspace</div>
          ${nav.slice(0, 7).map(([key, label, href, icon]) => `<a href="${href}" ${active === key ? 'aria-current="page"' : ""}><span class="admin-nav__icon">${icons[icon]}</span><span>${label}</span></a>`).join("")}
          <div class="admin-nav__label">Manage</div>
          ${nav.slice(7).map(([key, label, href, icon]) => `<a href="${href}" ${active === key ? 'aria-current="page"' : ""}><span class="admin-nav__icon">${icons[icon]}</span><span>${label}</span></a>`).join("")}
        </nav>
        <div class="admin-user"><span class="agent__avatar">AD</span><span class="agent__info"><strong>Admin Demo</strong><small>Company owner</small></span></div>
      </aside>
      <div class="admin-main">
        <header class="admin-header"><span class="admin-header__trail">46 Real Estate / ${title}</span><div class="admin-header__actions"><a class="button button--outline button--small" href="#/home">เปิด Public Website</a><button class="icon-button" type="button" data-action="notify" aria-label="การแจ้งเตือน">◌</button></div></header>
        <main class="admin-content" id="main-content">
          <div class="admin-titlebar"><div><h1>${title}</h1><p>${subtitle}</p></div><div class="admin-titlebar__actions">${actions}</div></div>
          ${content}
        </main>
      </div>
    </div>`;
  }

  function statusBadge(label) {
    const cls = label === "Published" || label === "Available" || label === "Active" ? "published" : label === "Draft" || label === "Review" || label === "New" ? "draft" : label === "Error" || label === "Spam" ? "error" : "closed";
    return `<span class="status status--${cls}">${label}</span>`;
  }

  function formatDistance(meters) {
    return meters < 1000 ? `${meters.toLocaleString()} ม.` : `${(meters / 1000).toFixed(1)} กม.`;
  }

  window.UI = { publicHeader, footer, propertyCard, adminShell, statusBadge, brand, formatDistance, statePanel };
})();
