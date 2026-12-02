(function () {
  const data = window.PROTOTYPE_DATA;
  const UI = window.UI;

  function page(active, content) {
    return `${UI.publicHeader(active)}<main id="main-content">${content}</main>${UI.footer()}`;
  }

  function homeEnglish() {
    const hot = data.properties.filter((p) => p.hot).sort((a, b) => a.featuredOrder - b.featuredOrder);
    const featured = hot[window.PrototypeState.carouselIndex % hot.length];
    return page("home", `
      <section class="hero" data-owner="BO"><div class="container hero__inner"><div class="hero__copy"><span class="eyebrow">Curated property. Considered living.</span><h1>The right place<br /><em>for your next chapter</em></h1><p>Discover property for sale, rent and business transfer, presented with clear information by a team that understands both places and people.</p></div><form class="search-bar" data-action="hero-search" data-owner="SYSTEM"><div class="search-field"><label for="hero-transaction-en">I want to</label><select id="hero-transaction-en" name="transaction"><option value="เช่า">Rent</option><option value="ขาย">Buy</option><option value="เซ้ง">Business transfer</option></select></div><div class="search-field search-field--text"><label for="hero-location-en">Location or project</label><input id="hero-location-en" name="query" placeholder="e.g. Sathorn, Charoen Nakhon" /></div><div class="search-field"><label for="hero-type-en">Property type</label><select id="hero-type-en" name="type"><option value="ทั้งหมด">All types</option><option value="คอนโด">Condominium</option><option value="บ้านเดี่ยว">House</option><option value="อาคารพาณิชย์">Commercial</option><option value="ที่ดิน">Land</option></select></div><button class="button button--gold" type="submit">Find property</button></form><div class="hero__note">All names, properties, prices and contacts in this prototype are demo data.</div></div></section>
      <section class="trust-strip" data-owner="BO"><div class="trust-item"><strong>Every property type</strong><span>Homes, condominiums, land and investments</span></div><div class="trust-item"><strong>Bangkok & perimeter</strong><span>Designed to expand nationwide</span></div><div class="trust-item"><strong>Governed information</strong><span>Published by the company back office</span></div><div class="trust-item"><strong>Direct contact</strong><span>LINE, email or a short callback form</span></div></section>
      <section class="section section--ivory" data-owner="BO"><div class="container"><div class="section-head"><div><span class="eyebrow">Discover by lifestyle</span><h2>Start with what matters around you</h2><p class="lede">Transit, education, pet policy and move-in readiness become transparent discovery criteria.</p></div><a class="button button--outline" href="#/search">Open all filters</a></div><div class="collection-grid">${data.collections.map((c) => `<a class="collection-card" href="#/collection/${c.slug}"><img src="${c.image}" alt="Demo collection" /><div class="collection-card__body"><span class="article-card__category">${c.eyebrow}</span><h3>${c.slug === "near-transit" ? "Near BTS / MRT" : c.slug === "near-education" ? "Near schools & universities" : c.slug === "pet-friendly" ? "Pet-friendly homes" : "Ready to move"}</h3><p>Representative localized collection content.</p></div></a>`).join("")}</div></div></section>
      <section class="section"><div class="container"><div class="section-head"><div><span class="eyebrow">Hot property</span><h2>Properties to watch</h2><p class="lede">A Back Office curated and scheduled carousel.</p></div><div class="carousel-actions"><button class="icon-button" data-action="carousel" data-direction="prev" aria-label="Previous">←</button><span>${window.PrototypeState.carouselIndex + 1} / ${hot.length}</span><button class="icon-button" data-action="carousel" data-direction="next" aria-label="Next">→</button></div></div><div class="hot-carousel">${UI.propertyCard(featured)}</div></div></section>
      <section class="section section--navy" data-owner="BO"><div class="container"><span class="eyebrow">What we do</span><h2>Property advice made clear</h2><div class="service-grid"><article class="service-card"><h3>Buy & sell</h3><p>Present the facts buyers need and help owners communicate each property clearly.</p></article><article class="service-card"><h3>Long-term rent</h3><p>Find a home that fits real life without turning the experience into booking.</p></article><article class="service-card"><h3>Transfer & investment</h3><p>Support commercial buildings, land, apartments and business opportunities.</p></article></div><a class="button button--gold" href="#/services">Explore services</a></div></section>
      <section class="section section--ivory" data-owner="BO"><div class="container story-layout"><div><span class="eyebrow">46 approach</span><h2>People, place and useful context</h2></div><div><p class="lede">Our company portfolio explains how we organize property, location and client needs into information that supports a confident conversation.</p><a class="button button--navy" href="#/about">About 46 Real Estate</a></div></div></section>
      <section class="section" data-owner="BO"><div class="container"><div class="section-head"><div><span class="eyebrow">Property journal</span><h2>Read the city with context</h2></div><a class="button button--outline" href="#/content">View insights</a></div><div class="article-grid">${data.articles.map((a, i) => `<article class="article-card"><a href="#/article/${i ? "rental-checklist" : "charoen-nakhon"}"><div class="article-card__media"><img src="${a.image}" alt="Demo editorial" /></div><div class="article-card__body"><span class="article-card__category">${a.category}</span><h3>${i ? "A practical property guide" : "Charoen Nakhon: a new riverside rhythm"}</h3><p>Representative approved English content for product review.</p></div></a></article>`).join("")}</div></div></section>
      <section class="section section--tight"><div class="container"><div class="cta-panel" data-owner="BO"><div class="cta-panel__inner"><div><span class="eyebrow">Talk to us</span><h2>Looking for a property, listing one, or partnering with us?</h2><p>Leave your name, phone number and a short message. This is not a booking.</p></div><a class="button button--gold" href="#/contact">Start a conversation</a></div></div></div></section>`);
  }

  function home() {
    if (window.PrototypeState.lang === "EN") return homeEnglish();
    const hot = data.properties.filter((p) => p.hot).sort((a, b) => a.featuredOrder - b.featuredOrder);
    const featured = hot[window.PrototypeState.carouselIndex % hot.length];
    return page("home", `
      <section class="hero" data-owner="BO">
        <div class="container hero__inner">
          <div class="hero__copy">
            <span class="eyebrow">Curated property. Considered living.</span>
            <h1>พื้นที่ที่ใช่<br /><em>สำหรับบทต่อไปของคุณ</em></h1>
            <p>ค้นหาอสังหาริมทรัพย์เพื่อขาย เช่า และเซ้ง พร้อมคำแนะนำที่ชัดเจนจากทีมที่เข้าใจทั้งทรัพย์และผู้คน</p>
          </div>
          <form class="search-bar" data-action="hero-search" data-owner="SYSTEM">
            <div class="search-field"><label for="hero-transaction">ฉันต้องการ</label><select id="hero-transaction" name="transaction"><option>เช่า</option><option>ขาย</option><option>เซ้ง</option></select></div>
            <div class="search-field search-field--text"><label for="hero-location">ทำเลหรือโครงการ</label><input id="hero-location" name="query" placeholder="เช่น สาทร, เจริญนคร" /></div>
            <div class="search-field"><label for="hero-type">ประเภททรัพย์</label><select id="hero-type" name="type"><option>ทั้งหมด</option><option>คอนโด</option><option>บ้านเดี่ยว</option><option>อาคารพาณิชย์</option><option>ที่ดิน</option></select></div>
            <button class="button button--gold" type="submit">ค้นหาทรัพย์</button>
          </form>
          <div class="hero__note">ข้อความ ภาพ และข้อมูลทั้งหมดใน Prototype เป็นข้อมูลสมมติ</div>
        </div>
      </section>

      <section class="trust-strip" data-owner="BO">
        <div class="trust-item"><strong>ทุกประเภทอสังหา</strong><span>บ้าน คอนโด ที่ดิน อาคาร และทรัพย์ลงทุน</span></div>
        <div class="trust-item"><strong>กรุงเทพฯ และปริมณฑล</strong><span>พร้อมรองรับการขยายพื้นที่ทั่วประเทศ</span></div>
        <div class="trust-item"><strong>ข้อมูลผ่านการดูแล</strong><span>เผยแพร่โดยทีม Backoffice ของบริษัท</span></div>
        <div class="trust-item"><strong>ติดต่อได้โดยตรง</strong><span>LINE, Email หรือแบบฟอร์มสั้น</span></div>
      </section>

      <section class="section section--ivory" data-owner="BO">
        <div class="container">
          <div class="section-head reveal"><div class="section-head__copy"><span class="eyebrow">Discover by lifestyle</span><h2>ค้นหาจากสิ่งที่อยู่รอบตัว</h2><p class="lede">เดินทางสะดวก ใกล้สถานศึกษา อยู่กับสัตว์เลี้ยง หรือพร้อมย้ายเข้า แต่ละกลุ่มสร้างจากข้อมูลที่ตรวจสอบได้</p></div><a class="button button--outline" href="#/search">เปิดตัวกรองทั้งหมด</a></div>
          <div class="collection-grid">${data.collections.map((c) => `<a class="collection-card reveal" href="#/collection/${c.slug}" data-owner="BO"><img src="${c.image}" alt="ภาพสาธิต ${c.title}" loading="lazy" /><div class="collection-card__body"><span class="collection-card__icon">${c.icon}</span><span class="article-card__category">${c.eyebrow}</span><h3>${c.title}</h3><p>${c.summary}</p><small>${c.count} รายการ Demo</small></div></a>`).join("")}</div>
        </div>
      </section>

      <section class="section" data-owner="BO">
        <div class="container">
          <div class="section-head reveal"><div class="section-head__copy"><span class="eyebrow">Hot property</span><h2>ทรัพย์ที่น่าจับตา</h2><p class="lede">คัดเลือก จัดลำดับ และกำหนดช่วงเวลาจาก Backoffice</p></div><div class="carousel-actions"><button class="icon-button" data-action="carousel" data-direction="prev" aria-label="รายการก่อนหน้า">←</button><span>${window.PrototypeState.carouselIndex + 1} / ${hot.length}</span><button class="icon-button" data-action="carousel" data-direction="next" aria-label="รายการถัดไป">→</button></div></div>
          <div class="hot-carousel">${UI.propertyCard(featured)}</div>
        </div>
      </section>

      <section class="section section--navy" data-owner="BO">
        <div class="container">
          <span class="eyebrow">What we do</span><h2>มากกว่าการพาไปดูทรัพย์</h2><p class="lede">เราออกแบบการสื่อสารให้เหมาะกับความต้องการของผู้ค้นหา เจ้าของทรัพย์ และพาร์ตเนอร์</p>
          <div class="service-grid">
            <article class="service-card reveal"><div class="service-card__icon">⌂</div><h3>ซื้อและขาย</h3><p>คัดกรองข้อมูลสำคัญของทรัพย์ ทำให้ผู้ซื้อเห็นภาพและเจ้าของนำเสนอทรัพย์ได้ชัดเจน</p></article>
            <article class="service-card reveal"><div class="service-card__icon">◇</div><h3>เช่าระยะยาว</h3><p>ค้นหาบ้านและคอนโดที่เหมาะกับรูปแบบชีวิต โดยไม่ทำให้ประสบการณ์กลายเป็นระบบ Booking</p></article>
            <article class="service-card reveal"><div class="service-card__icon">▦</div><h3>เซ้งและทรัพย์ลงทุน</h3><p>รองรับอาคารพาณิชย์ ที่ดิน อพาร์ตเมนต์ และโอกาสทางธุรกิจที่ต้องการข้อมูลเฉพาะ</p></article>
          </div>
        </div>
      </section>

      <section class="section section--ivory" data-owner="BO">
        <div class="container story-layout">
          <div class="story-image reveal"><img src="https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1500&q=86" alt="บ้านสมัยใหม่ ข้อมูลสาธิต" loading="lazy" /><div class="story-image__caption">พื้นที่ทุกแห่งมีบริบท หน้าที่ของเราคือทำให้ข้อมูลนั้นเข้าใจง่ายและนำไปตัดสินใจได้</div></div>
          <div class="story-copy reveal"><span class="eyebrow">46 approach</span><h2>มองทรัพย์ให้ครบ<br />ก่อนพาใครไปพบ</h2><p class="lede">เรานำรายละเอียดของทรัพย์ ทำเล และความต้องการของผู้คนมาจัดวางในภาษาที่ตรงไปตรงมา</p><ul class="story-points"><li><strong>01</strong><span>ข้อมูลสำคัญอ่านง่าย แยกขาย เช่า และเซ้งอย่างชัดเจน</span></li><li><strong>02</strong><span>ผู้รับผิดชอบของแต่ละทรัพย์ติดต่อได้ โดยบริษัทเป็นช่องทางสำรอง</span></li><li><strong>03</strong><span>เนื้อหาสองภาษาและโครงสร้าง SEO ที่เติบโตไปกับพื้นที่ใหม่</span></li></ul><a class="button button--navy" href="#/portfolio">รู้จักแนวทางของเรา</a></div>
        </div>
      </section>

      <section class="section" data-owner="BO"><div class="container"><div class="section-head reveal"><div><span class="eyebrow">Property journal</span><h2>อ่านเมืองให้ลึกขึ้น</h2></div><a class="button button--outline" href="#/content">ดูบทความทั้งหมด</a></div><div class="article-grid">${data.articles.map((a, i) => `<article class="article-card reveal"><a href="#/article/${i ? "rental-checklist" : "charoen-nakhon"}"><div class="article-card__media"><img src="${a.image}" alt="ภาพประกอบสาธิต ${a.title}" loading="lazy" /></div><div class="article-card__body"><span class="article-card__category">${a.category}</span><h3>${a.title}</h3><p>${a.excerpt}</p><small>${a.read}</small></div></a></article>`).join("")}</div></div></section>

      <section class="section section--tight"><div class="container"><div class="cta-panel reveal" data-owner="BO"><div class="cta-panel__inner"><div><span class="eyebrow">Talk to us</span><h2>มีทรัพย์ที่อยากขาย ปล่อยเช่า หรืออยากร่วมงานกับเรา?</h2><p>บอกเพียงชื่อ เบอร์โทร และเรื่องที่ต้องการคุย ทีมงานจะติดต่อกลับตามช่องทางที่ให้ไว้</p></div><div class="cta-panel__actions"><a class="button button--gold" href="#/contact">ฝากข้อมูลติดต่อ</a><button class="button button--outline" style="color:white;border-color:#6c7c8b" data-action="line-demo">เปิด LINE Demo</button></div></div></div></div></section>
    `);
  }

  function filteredProperties() {
    const f = window.PrototypeState.filters;
    let items = data.properties.filter((p) => p.available);
    if (f.transaction !== "ทั้งหมด") items = items.filter((p) => p.transaction.includes(f.transaction));
    if (f.type !== "ทั้งหมด") items = items.filter((p) => p.type === f.type);
    if (f.district !== "ทั้งหมด") items = items.filter((p) => p.district === f.district);
    if (f.min) items = items.filter((p) => p.price >= Number(f.min));
    if (f.max) items = items.filter((p) => p.price <= Number(f.max));
    if (f.bedrooms !== "ทั้งหมด") items = items.filter((p) => p.beds >= Number(f.bedrooms));
    if (f.bathrooms !== "ทั้งหมด") items = items.filter((p) => p.baths >= Number(f.bathrooms));
    if (f.areaMin) items = items.filter((p) => p.area >= Number(f.areaMin));
    if (f.furnishing !== "ทั้งหมด") items = items.filter((p) => p.furnishing === f.furnishing);
    if (f.pet === "อนุญาต") items = items.filter((p) => p.petPolicy === "อนุญาต");
    if (f.moveIn !== "ทั้งหมด") items = items.filter((p) => p.moveIn === f.moveIn);
    if (f.amenity !== "ทั้งหมด") items = items.filter((p) => p.amenities.includes(f.amenity));
    if (f.nearby !== "ทั้งหมด") items = items.filter((p) => (p.nearby || []).some((place) => place.category === f.nearby));
    if (f.query) items = items.filter((p) => `${p.titleTh} ${p.location} ${p.type}`.toLowerCase().includes(f.query.toLowerCase()));
    if (f.sort === "price-asc") items.sort((a, b) => a.price - b.price);
    if (f.sort === "price-desc") items.sort((a, b) => b.price - a.price);
    return items;
  }

  function search() {
    const f = window.PrototypeState.filters;
    let items = filteredProperties();
    const demoState = window.PrototypeState.demoState;
    if (demoState === "empty") items = [];
    const pageSize = 2;
    const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
    const currentPage = Math.min(Number(f.page) || 1, totalPages);
    const pageItems = items.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    const districts = [...new Set(data.properties.map((p) => p.district))];
    const suggestions = [...new Set(data.properties.flatMap((p) => [p.district, p.location, p.titleTh]))];
    return page("search", `
      <section class="page-hero"><div class="container"><div class="breadcrumb"><span>หน้าหลัก</span><span>ค้นหาทรัพย์</span></div><span class="eyebrow">Property discovery</span><h1>ค้นหาพื้นที่ที่ตรงกับชีวิต</h1><p>ปรับตัวกรองแล้วผลลัพธ์จะเปลี่ยนทันที ในระบบจริงค่าทั้งหมดจะอยู่ใน URL เพื่อแชร์และย้อนกลับได้</p></div></section>
      <section class="section section--tight"><div class="container search-layout">
        <aside class="filter-panel" data-owner="SYSTEM"><div class="filter-panel__head"><h2>ตัวกรอง</h2><button class="button button--ghost button--small" data-action="toggle-filter">ซ่อน/แสดง</button></div><div class="filter-body">
          <div class="filter-group"><label for="filter-query">ทำเลหรือโครงการ</label><input class="input" id="filter-query" data-filter="query" value="${f.query}" placeholder="ค้นหาจากชื่อหรือทำเล" list="location-suggestions" /><datalist id="location-suggestions">${suggestions.map((value) => `<option value="${value}"></option>`).join("")}</datalist></div>
          <div class="filter-group"><label for="filter-transaction">ประเภทธุรกรรม</label><select class="select" id="filter-transaction" data-filter="transaction">${["ทั้งหมด","ขาย","เช่า","เซ้ง"].map((v) => `<option ${f.transaction === v ? "selected" : ""}>${v}</option>`).join("")}</select></div>
          <div class="filter-group"><label for="filter-type">ประเภททรัพย์</label><select class="select" id="filter-type" data-filter="type">${["ทั้งหมด","คอนโด","บ้านเดี่ยว","อาคารพาณิชย์","ที่ดิน"].map((v) => `<option ${f.type === v ? "selected" : ""}>${v}</option>`).join("")}</select></div>
          <div class="filter-group"><label for="filter-district">พื้นที่</label><select class="select" id="filter-district" data-filter="district">${["ทั้งหมด", ...districts].map((v) => `<option ${f.district === v ? "selected" : ""}>${v}</option>`).join("")}</select></div>
          <div class="filter-group"><span class="field-label">ช่วงราคา</span><div class="range-row"><input class="input" type="number" data-filter="min" value="${f.min}" placeholder="ต่ำสุด" aria-label="ราคาต่ำสุด" /><input class="input" type="number" data-filter="max" value="${f.max}" placeholder="สูงสุด" aria-label="ราคาสูงสุด" /></div></div>
          <div class="filter-group"><span class="field-label">ห้องและพื้นที่</span><div class="range-row"><select class="select" data-filter="bedrooms" aria-label="ห้องนอนขั้นต่ำ">${["ทั้งหมด","1","2","3","4"].map((v) => `<option ${f.bedrooms === v ? "selected" : ""} value="${v}">${v === "ทั้งหมด" ? "ห้องนอน" : `${v}+ ห้อง`}</option>`).join("")}</select><select class="select" data-filter="bathrooms" aria-label="ห้องน้ำขั้นต่ำ">${["ทั้งหมด","1","2","3"].map((v) => `<option ${f.bathrooms === v ? "selected" : ""} value="${v}">${v === "ทั้งหมด" ? "ห้องน้ำ" : `${v}+ ห้อง`}</option>`).join("")}</select></div><input class="input" type="number" data-filter="areaMin" value="${f.areaMin}" placeholder="พื้นที่ขั้นต่ำ (ตร.ม.)" aria-label="พื้นที่ขั้นต่ำ" style="margin-top:8px" /></div>
          <div class="filter-group"><label for="filter-nearby">ใกล้สถานที่</label><select class="select" id="filter-nearby" data-filter="nearby">${["ทั้งหมด","รถไฟฟ้า","โรงเรียน","มหาวิทยาลัย","โรงพยาบาล","ห้างสรรพสินค้า"].map((v) => `<option ${f.nearby === v ? "selected" : ""}>${v}</option>`).join("")}</select><span class="field-hint">ระยะทางที่แสดงเป็นระยะประมาณจากพิกัด</span></div>
          <div class="filter-group"><label for="filter-furnishing">เฟอร์นิเจอร์</label><select class="select" id="filter-furnishing" data-filter="furnishing">${["ทั้งหมด","Fully furnished","Partly furnished","Unfurnished"].map((v) => `<option ${f.furnishing === v ? "selected" : ""}>${v}</option>`).join("")}</select><label class="checkbox-row" style="margin-top:12px"><input type="checkbox" data-filter-check="pet" ${f.pet === "อนุญาต" ? "checked" : ""} /> อนุญาตสัตว์เลี้ยง</label></div>
          <div class="filter-group"><label for="filter-move-in">ความพร้อมเข้าอยู่</label><select class="select" id="filter-move-in" data-filter="moveIn">${["ทั้งหมด","พร้อมเข้าอยู่","นัดส่งมอบ","พร้อมโอน"].map((v) => `<option ${f.moveIn === v ? "selected" : ""}>${v}</option>`).join("")}</select></div>
          <div class="filter-group dynamic-field"><label for="filter-amenity">สิ่งอำนวยความสะดวก</label><select class="select" id="filter-amenity" data-filter="amenity">${["ทั้งหมด","Pet friendly","Private lift","ฟิตเนส","สวนส่วนตัว"].map((v) => `<option ${f.amenity === v ? "selected" : ""}>${v}</option>`).join("")}</select><span class="field-hint">Dynamic Filter จาก Attribute Definition และกรองผลจริง</span></div>
          <button class="button button--outline button--block" data-action="reset-filters">ล้างตัวกรอง</button>
        </div></aside>
          <div><div class="results-toolbar"><div><strong>${items.length} รายการสาธิต</strong><div class="fineprint">เฉพาะ Published + Available · หน้า ${currentPage}/${totalPages}</div></div><div class="toolbar-controls"><a class="button button--soft button--small" href="#/compare">เปรียบเทียบ (${window.PrototypeState.compare.size})</a><select class="select" data-filter="sort" aria-label="เรียงผลลัพธ์"><option value="recommended" ${f.sort === "recommended" ? "selected" : ""}>แนะนำ</option><option value="price-asc" ${f.sort === "price-asc" ? "selected" : ""}>ราคาต่ำไปสูง</option><option value="price-desc" ${f.sort === "price-desc" ? "selected" : ""}>ราคาสูงไปต่ำ</option></select></div></div>
          <div class="active-filters">${data.collections.map((c) => `<a class="filter-chip" href="#/collection/${c.slug}">${c.title}</a>`).join("")}</div><div class="active-filters">${[f.transaction,f.type,f.district,f.nearby,f.furnishing].filter((v) => v !== "ทั้งหมด").map((v) => `<span class="filter-chip">${v}</span>`).join("")}${f.pet === "อนุญาต" ? '<span class="filter-chip">Pet friendly</span>' : ""}${f.query ? `<span class="filter-chip">“${f.query}”</span>` : ""}</div>
          ${demoState === "loading" ? UI.statePanel("loading") : demoState === "error" ? UI.statePanel("error") : items.length ? `<div class="property-grid results-grid">${pageItems.map(UI.propertyCard).join("")}</div><nav class="pagination" aria-label="หน้าผลการค้นหา">${Array.from({ length: totalPages }, (_, i) => `<button class="icon-button ${currentPage === i + 1 ? "is-active" : ""}" data-action="search-page" data-page="${i + 1}" aria-current="${currentPage === i + 1 ? "page" : "false"}">${i + 1}</button>`).join("")}</nav>` : `<div class="empty-state"><div class="empty-state__icon">⌕</div><h3>ยังไม่พบทรัพย์ที่ตรงกับตัวกรอง</h3><p class="muted">ลองขยายช่วงราคา เปลี่ยนพื้นที่ หรือล้างตัวกรองทั้งหมด</p><button class="button button--navy" data-action="reset-filters">ล้างตัวกรอง</button></div>`}
        </div>
      </div></section>`);
  }

  function property(id) {
    const p = data.properties.find((item) => item.id === id) || data.properties[0];
    const related = data.properties.filter((item) => item.id !== p.id && item.available).slice(0, 3);
    const images = [...p.images, ...p.images].slice(0, 3);
    return page("search", `
      <section class="detail-hero"><div class="container"><div class="detail-topline"><div class="breadcrumb"><span>ค้นหาทรัพย์</span><span>${p.type}</span><span>${p.code}</span></div><div class="detail-actions"><button class="button button--outline button--small" data-action="share">แชร์</button><button class="button button--outline button--small" data-action="favorite" data-id="${p.id}">${window.PrototypeState.favorites.has(p.id) ? "♥ บันทึกแล้ว" : "♡ บันทึก"}</button></div></div>
        <div class="gallery" data-owner="BO">${images.map((src, i) => `<div class="gallery__item"><img src="${src}" alt="ภาพสาธิต ${p.titleTh} ${i + 1}" />${i === 0 ? `<button class="gallery__count" data-action="gallery">ดู ${p.images.length} ภาพ</button>` : ""}</div>`).join("")}</div>
        ${!p.available ? `<div class="unavailable-banner"><div><strong>ทรัพย์นี้ไม่พร้อมให้บริการแล้ว</strong><div>หน้าเดิมยังเปิดได้เพื่อความต่อเนื่อง แต่ถูกถอดจากผลค้นหาและ Sitemap</div></div><a class="button button--navy button--small" href="#related">ดูทรัพย์ใกล้เคียง</a></div>` : ""}
      </div></section>
      <section><div class="container detail-layout"><article class="detail-main"><span class="eyebrow">${p.transaction.join(" · ")} · ${p.code}</span><h1>${p.titleTh}</h1><p class="detail-location">${p.location}</p><div class="detail-price">${p.priceLabel}</div>
        <div class="detail-facts" data-owner="SYSTEM"><div class="detail-fact"><small>ห้องนอน</small><strong>${p.beds || "—"}</strong></div><div class="detail-fact"><small>ห้องน้ำ</small><strong>${p.baths || "—"}</strong></div><div class="detail-fact"><small>พื้นที่</small><strong>${p.area.toLocaleString()} ตร.ม.</strong></div><div class="detail-fact"><small>ชั้น / ขนาด</small><strong>${p.floor}</strong></div></div>
        <div class="content-block" data-owner="BO"><h2>รายละเอียดทรัพย์</h2><p>${p.description}</p><p>เนื้อหาส่วนนี้เป็นข้อมูลสาธิตและแก้ไขแยกภาษาไทย/อังกฤษผ่าน Backoffice พร้อม Preview ก่อน Publish</p></div>
        <div class="content-block" data-owner="BO"><h2>จุดเด่น</h2><div class="active-filters">${p.tags.map((tag) => `<span class="filter-chip">${tag}</span>`).join("")}</div></div>
        <div class="content-block" data-owner="BO"><h2>สิ่งอำนวยความสะดวก</h2><ul class="amenity-grid">${p.amenities.map((a) => `<li>${a}</li>`).join("")}</ul></div>
        <div class="content-block media-showcase" data-owner="BO"><div><span class="eyebrow">Floor plan · Demo</span><h2>แปลนพื้นที่</h2><div class="floor-plan" role="img" aria-label="แปลนห้องสาธิต"><span class="floor-room floor-room--living">Living</span><span class="floor-room">Bedroom 1</span><span class="floor-room">Bedroom 2</span><span class="floor-room floor-room--small">Kitchen</span></div><p class="fineprint">Media type และ Alt text จัดการผ่าน Back Office หลัง Drive import</p></div><div><span class="eyebrow">Property video · Demo</span><h2>ชมบรรยากาศทรัพย์</h2><button class="video-poster" data-action="video-demo" style="background-image:url('${p.images[1] || p.image}')"><span class="video-poster__play">▶</span><span>เล่นวิดีโอสาธิต</span><small>Custom poster · ไม่แสดง YouTube UI</small></button></div></div>
        <div class="content-block" data-owner="SYSTEM"><h2>สถานที่ใกล้เคียง</h2><p class="fineprint">คำนวณจากพิกัดโครงการ/ทรัพย์ เป็นระยะเส้นตรงโดยประมาณ ไม่ใช่ระยะเดินจริง</p><div class="nearby-grid">${(p.nearby || []).map((place) => `<div class="nearby-item"><span class="nearby-item__icon">⌾</span><span><strong>${place.name}</strong><small>${place.category} · ตรวจสอบจาก POI master</small></span><span class="nearby-item__distance">ประมาณ ${UI.formatDistance(place.distance)}</span></div>`).join("")}</div></div>
        <div class="content-block" data-owner="SYSTEM"><h2>ทำเลโดยประมาณ</h2><p class="fineprint">ตำแหน่ง Public เป็นตำแหน่งโดยประมาณ ที่อยู่และข้อมูลเจ้าของจริงไม่ส่งออกสู่หน้า Public</p><div class="map-frame" id="property-map" data-lat="${p.lat}" data-lng="${p.lng}"></div></div>
      </article>
      <aside class="detail-sidebar"><div class="contact-card" data-owner="BO"><span class="eyebrow">Responsible agent</span><h3>${p.available ? "สนใจทรัพย์นี้?" : "มองหาทรัพย์ใกล้เคียง?"}</h3><div class="agent"><span class="agent__avatar">${p.agentInitials}</span><span class="agent__info"><strong>${p.agent}</strong><small>Property Advisor · Demo</small></span></div><div class="contact-card__actions"><button class="button button--gold" data-action="open-inquiry" data-property="${p.id}">ส่งข้อมูลให้ติดต่อกลับ</button><button class="button button--navy" data-action="line-demo">คุยผ่าน LINE Demo</button><a class="button button--outline" href="mailto:${data.company.email}">ส่ง Email</a></div><div class="mini-note">นี่คือช่องทางติดต่อ ไม่ใช่การจอง ระบบจะไม่ล็อกห้องหรือยืนยัน Availability แบบ Real-time</div></div></aside></div></section>
      <section class="section section--ivory" id="related"><div class="container"><div class="section-head"><div><span class="eyebrow">Related property</span><h2>ทรัพย์ที่อาจเหมาะกับคุณ</h2></div><a class="button button--outline" href="#/search">ค้นหาเพิ่มเติม</a></div><div class="property-grid">${related.map(UI.propertyCard).join("")}</div></div></section>`);
  }

  function compare() {
    let items = [...window.PrototypeState.compare].map((id) => data.properties.find((p) => p.id === id)).filter(Boolean).slice(0, 4);
    if (window.PrototypeState.demoState === "empty") items = [];
    if (window.PrototypeState.demoState === "closed" && !items.some((p) => !p.available)) items.push(data.properties.find((p) => !p.available));
    if (!items.length) return page("search", `<section class="page-hero"><div class="container"><span class="eyebrow">Property compare</span><h1>เริ่มเปรียบเทียบทรัพย์</h1><p>เลือกทรัพย์ประเภทธุรกรรมเดียวกันได้สูงสุด 4 รายการ</p></div></section><section class="section"><div class="container">${UI.statePanel("empty")}<div class="state-actions"><a class="button button--navy" href="#/search">เลือกทรัพย์จากผลค้นหา</a></div></div></section>`);
    const commonTransactions = ["ขาย", "เช่า", "เซ้ง"].filter((type) => items.every((p) => p.transaction.includes(type)));
    while (items.length < 4) items.push(null);
    const cell = (p, fn, cls = "") => `<div class="compare-cell ${cls} ${p && !p.available ? "compare-unavailable" : ""}">${p ? fn(p) : '<span class="muted">ยังไม่ได้เลือก</span>'}</div>`;
    return page("search", `<section class="page-hero"><div class="container"><div class="breadcrumb"><span>ค้นหาทรัพย์</span><span>เปรียบเทียบ</span></div><span class="eyebrow">Property compare</span><h1>เห็นความต่างในมุมเดียว</h1><p>เปรียบเทียบเฉพาะประเภทธุรกรรมที่เข้ากันได้ และแสดง Comparable attributes จาก Backoffice</p></div></section><section class="section section--tight"><div class="container"><div class="section-head"><div><h2>เปรียบเทียบ ${items.filter(Boolean).length} รายการ</h2><p class="muted">ประเภทธุรกรรมร่วม: ${commonTransactions.join(" / ") || "ไม่เข้ากัน — กรุณานำรายการออก"} · สูงสุด 4 รายการ</p></div><div class="section-head__actions"><button class="button button--ghost" data-action="clear-compare">ล้างทั้งหมด</button><a class="button button--outline" href="#/search">เลือกทรัพย์ใหม่</a></div></div>${commonTransactions.length ? "" : '<div class="unavailable-banner"><strong>รายการมีประเภทธุรกรรมไม่เข้ากัน</strong><span>Production จะป้องกันตั้งแต่ตอนเลือก และไม่เปรียบเทียบราคาข้ามบริบท</span></div>'}<div class="compare-wrap"><div class="compare-table" data-owner="SYSTEM">
      <div class="compare-cell compare-label">รายการ</div>${items.map((p) => cell(p, (x) => `<button class="button button--ghost button--small" data-action="remove-compare" data-id="${x.id}">นำออก</button>`)).join("")}
      <div class="compare-cell compare-label">ภาพ</div>${items.map((p) => cell(p, (x) => `<a href="#/property/${x.id}"><img src="${x.image}" alt="${x.titleTh}" /></a>`, "compare-image")).join("")}
      <div class="compare-cell compare-label">ชื่อทรัพย์</div>${items.map((p) => cell(p, (x) => `<a class="compare-title" href="#/property/${x.id}">${x.titleTh}</a><div class="fineprint">${x.location}</div>${!x.available ? '<span class="status status--closed">ไม่พร้อมให้บริการ</span>' : ""}`)).join("")}
      <div class="compare-cell compare-label">ราคา</div>${items.map((p) => cell(p, (x) => `<strong>${x.priceLabel}</strong>`, p && p.price === Math.min(...items.filter(Boolean).map((x) => x.price)) ? "compare-best" : "")).join("")}
      <div class="compare-cell compare-label">ประเภทธุรกรรม</div>${items.map((p) => cell(p, (x) => x.transaction.join(" / "))).join("")}
      <div class="compare-cell compare-label">พื้นที่ใช้สอย</div>${items.map((p) => cell(p, (x) => `${x.area.toLocaleString()} ตร.ม.`)).join("")}
      <div class="compare-cell compare-label">ห้องนอน / ห้องน้ำ</div>${items.map((p) => cell(p, (x) => `${x.beds || "—"} / ${x.baths || "—"}`)).join("")}
      <div class="compare-cell compare-label">Pet friendly</div>${items.map((p) => cell(p, (x) => x.amenities.includes("Pet friendly") ? "มี" : "ไม่ระบุ")).join("")}
      <div class="compare-cell compare-label">ผู้รับผิดชอบ</div>${items.map((p) => cell(p, (x) => x.agent)).join("")}
      </div></div></div></section>`);
  }

  function collection(slug) {
    const c = data.collections.find((item) => item.slug === slug) || data.collections[0];
    let items = data.properties.filter((p) => p.available);
    if (c.slug === "near-transit") items = items.filter((p) => (p.nearby || []).some((x) => x.category === "รถไฟฟ้า" && x.distance <= 1000));
    if (c.slug === "near-education") items = items.filter((p) => (p.nearby || []).some((x) => ["โรงเรียน","มหาวิทยาลัย"].includes(x.category)));
    if (c.slug === "pet-friendly") items = items.filter((p) => p.petPolicy === "อนุญาต");
    if (c.slug === "ready-to-move") items = items.filter((p) => p.moveIn === "พร้อมเข้าอยู่");
    return page("search", `<section class="page-hero" data-owner="BO"><div class="container"><div class="breadcrumb"><span>ค้นหาทรัพย์</span><span>Discovery Collection</span></div><span class="eyebrow">${c.eyebrow}</span><h1>${c.title}</h1><p>${c.summary}</p></div></section><section class="section section--tight"><div class="container"><div class="section-head"><div><span class="eyebrow">Curated discovery</span><h2>${items.length} รายการสาธิต</h2><p class="muted">Rule: ${c.rule} · ผลลัพธ์บังคับ Published + Available ทุกครั้ง</p></div><a class="button button--outline" href="#/search">ปรับตัวกรองเพิ่มเติม</a></div><div class="property-grid">${items.map(UI.propertyCard).join("")}</div><div class="mini-note" style="margin-top:30px">หน้า Production จะ index ได้เฉพาะ Collection ที่มีเนื้อหา TH/EN, Inventory เพียงพอ และผ่าน SEO Publication Gate</div></div></section>`);
  }

  function about() {
    return page("portfolio", `<section class="page-hero" data-owner="BO"><div class="container"><div class="breadcrumb"><span>บริษัท</span><span>เกี่ยวกับเรา</span></div><span class="eyebrow">About 46 Real Estate</span><h1>เข้าใจทรัพย์<br />และเคารพบริบทของคน</h1><p>หน้า Company Profile สาธิต เนื้อหาจริงต้องมาจากข้อมูลบริษัทที่อนุมัติและห้ามสร้างคำกล่าวอ้างเอง</p></div></section><section class="section"><div class="container story-layout"><div><span class="eyebrow">Our purpose</span><h2>ทำให้ข้อมูลอสังหา<br />ชัดพอสำหรับบทสนทนาที่ดี</h2></div><div data-owner="PENDING"><p class="lede">46 Real Estate ให้บริการนายหน้า ซื้อ ขาย เช่า และเซ้งอสังหาริมทรัพย์หลายประเภท โดยเริ่มจากกรุงเทพฯ และปริมณฑล</p><div class="mini-note">Pending: ประวัติบริษัท วิสัยทัศน์ ทีม ใบอนุญาต และภาพจริงที่ได้รับอนุมัติ</div></div></div></section><section class="section section--ivory"><div class="container"><div class="section-head"><div><span class="eyebrow">Explore</span><h2>รู้จักวิธีทำงานของเรา</h2></div></div><div class="service-grid"><a class="service-card" href="#/services"><h3>บริการ</h3><p>ซื้อ ขาย เช่า เซ้ง และการประสานงานกับเจ้าของหรือพาร์ตเนอร์</p></a><a class="service-card" href="#/portfolio"><h3>Portfolio</h3><p>โครงสร้าง Case Study ที่รอแทนด้วยผลงานจริงที่อนุมัติ</p></a><a class="service-card" href="#/contact"><h3>พูดคุยกับเรา</h3><p>ติดต่อผ่าน LINE, Email หรือแบบฟอร์มสั้น</p></a></div></div></section>`);
  }

  function services() {
    return page("portfolio", `<section class="page-hero" data-owner="BO"><div class="container"><div class="breadcrumb"><span>บริษัท</span><span>บริการ</span></div><span class="eyebrow">Property services</span><h1>บริการที่เริ่มจาก<br />ข้อมูลและความเข้าใจ</h1><p>เราไม่ทำ Booking หรือรับชำระเงินบนเว็บไซต์ ทุก CTA นำไปสู่การติดต่อกับบริษัท</p></div></section><section class="section"><div class="container"><div class="service-grid"><article class="service-card" data-owner="BO"><span class="eyebrow">01</span><h2>ซื้อและขาย</h2><p>จัดข้อมูล ราคา สถานะ และสื่อของทรัพย์ให้ผู้ซื้อเห็นภาพและเจ้าของนำเสนอได้ชัดเจน</p><a href="#/search">ดูทรัพย์ขาย →</a></article><article class="service-card" data-owner="BO"><span class="eyebrow">02</span><h2>เช่าระยะยาว</h2><p>ค้นหาจากทำเล งบ พื้นที่ เฟอร์นิเจอร์ สัตว์เลี้ยง และสถานที่สำคัญรอบตัว</p><a href="#/search?transaction=%E0%B9%80%E0%B8%8A%E0%B9%88%E0%B8%B2">ดูทรัพย์เช่า →</a></article><article class="service-card" data-owner="BO"><span class="eyebrow">03</span><h2>เซ้งและลงทุน</h2><p>รองรับอาคารพาณิชย์ ที่ดิน อพาร์ตเมนต์ และโอกาสทางธุรกิจที่มีข้อมูลเฉพาะ</p><a href="#/contact">สอบถามทีมงาน →</a></article></div></div></section><section class="section section--navy"><div class="container"><span class="eyebrow">For owners & partners</span><h2>ฝากทรัพย์หรือร่วมงานกับเรา</h2><p class="lede">เริ่มด้วยชื่อ เบอร์โทร และรายละเอียดสั้น ๆ ไม่ต้องอัปโหลดรูปในแบบฟอร์ม Public</p><a class="button button--gold" href="#/contact">เริ่มติดต่อ</a></div></section>`);
  }

  function portfolio() {
    return page("portfolio", `<section class="portfolio-hero"><div class="portfolio-hero__copy" data-owner="BO"><span class="eyebrow">Company portfolio</span><h1>อสังหา<br /><span class="text-gold">คือเรื่องของคน</span></h1><p>หน้าสาธิตสำหรับเล่าแนวคิด วิธีทำงาน และตัวอย่าง Case Study โดยไม่สร้างคำกล่าวอ้างหรือสถิติจริงของบริษัท</p></div><div class="portfolio-hero__image" data-owner="BO" role="img" aria-label="ภาพสถาปัตยกรรมสาธิต"></div></section>
      <section class="section"><div class="container story-layout"><div><span class="eyebrow">Our perspective</span><h2>นำเสนอสิ่งที่สำคัญ<br />ไม่ทำให้ข้อมูลซับซ้อน</h2></div><div><p class="lede">46 Real Estate เชื่อมการเล่าเรื่องของทรัพย์เข้ากับข้อมูลที่ใช้ตัดสินใจ โดยรักษาความเป็นส่วนตัวและบริบทของแต่ละดีล</p><p class="muted">ข้อความจริงของบริษัทจะถูกแทนที่หลังได้รับ Company Profile ที่อนุมัติ</p></div></div></section>
      <section class="section section--ivory"><div class="container"><div class="section-head"><div><span class="eyebrow">Selected case studies</span><h2>ตัวอย่างรูปแบบผลงาน</h2><p class="muted">ทุก Case Study ด้านล่างเป็นโครงเนื้อหาสาธิต ไม่ใช่ผลงานจริง</p></div></div><div class="case-grid">
        <a class="case-card reveal" data-owner="BO" href="#/case-study/riverfront-positioning"><img src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=84" alt="Case study demo" /><div class="case-card__body"><span class="eyebrow">RESIDENTIAL · DEMO</span><h3>Positioning a riverfront residence</h3><p>โครงเรื่องการจัดชุดข้อมูล ภาพ และจุดเด่นเพื่อสื่อสารกับกลุ่มเป้าหมายที่เหมาะสม</p><strong>อ่าน Case Study →</strong></div></a>
        <a class="case-card reveal" data-owner="BO" href="#/case-study/commercial-corner"><img src="https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1400&q=84" alt="Case study demo" /><div class="case-card__body"><span class="eyebrow">COMMERCIAL · DEMO</span><h3>Reframing a commercial corner</h3><p>โครงเรื่องการนำเสนออาคารพาณิชย์ให้เห็นทั้งศักยภาพทำเลและข้อจำกัดอย่างตรงไปตรงมา</p><strong>อ่าน Case Study →</strong></div></a>
      </div></div></section>
      <section class="section section--navy"><div class="container"><span class="eyebrow">How we work</span><h2>จากข้อมูลที่กระจัดกระจาย<br />สู่ภาพที่พร้อมตัดสินใจ</h2><div class="service-grid"><div class="service-card"><div class="service-card__icon">01</div><h3>Understand</h3><p>ทำความเข้าใจทรัพย์ เจ้าของ และเป้าหมายของการนำเสนอ</p></div><div class="service-card"><div class="service-card__icon">02</div><h3>Structure</h3><p>จัดข้อมูล ราคา สถานะ ภาพ และคำอธิบายให้เป็นระบบ</p></div><div class="service-card"><div class="service-card__icon">03</div><h3>Connect</h3><p>เผยแพร่และเชื่อมผู้สนใจกับผู้รับผิดชอบผ่านช่องทางที่เหมาะสม</p></div></div></div></section>`);
  }

  function caseStudy(slug) {
    const commercial = slug === "commercial-corner";
    return page("portfolio", `<section class="page-hero" data-owner="BO"><div class="container"><div class="breadcrumb"><span>Portfolio</span><span>Case Study · Demo</span></div><span class="eyebrow">${commercial ? "Commercial" : "Residential"} · Demo case study</span><h1>${commercial ? "ทำให้ศักยภาพของหัวมุมพาณิชย์อ่านออก" : "จัดตำแหน่งเรื่องราวของที่อยู่อาศัยริมน้ำ"}</h1><p>โครง Case Study นี้ใช้สาธิต content hierarchy เท่านั้น ไม่ใช่ผลงานหรือผลลัพธ์จริงของบริษัท</p></div></section><section class="section"><div class="container article-layout"><article class="article-body" data-owner="BO"><img src="${commercial ? "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1500&q=86" : "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1500&q=86"}" alt="Case study demo" /><h2>Context</h2><p>เริ่มจากประเภททรัพย์ ทำเล กลุ่มผู้สนใจ ข้อจำกัด และข้อมูลที่มีอยู่ โดยไม่สร้าง claim ที่ไม่มีหลักฐาน</p><h2>Approach</h2><p>จัดลำดับภาพ รายละเอียด ราคา และจุดเด่นให้อ่านง่าย พร้อมเชื่อมไป Listing ที่เผยแพร่ได้จริง</p><h2>Outcome placeholder</h2><div class="mini-note">Pending business input: ผลลัพธ์ ตัวเลข คำรับรอง และสิทธิ์ใช้ภาพต้องได้รับอนุมัติก่อนเผยแพร่</div></article><aside class="article-sidebar" data-owner="SYSTEM"><span class="eyebrow">SEO governance</span><h3>System metadata</h3><p class="fineprint">Canonical, hreflang, robots และ CaseStudy schema สร้างจาก route + publication state</p><a class="button button--outline button--block" href="#/portfolio">กลับ Portfolio</a></aside></div></section>`);
  }

  function contentHub() {
    return page("article", `<section class="page-hero" data-owner="BO"><div class="container"><div class="breadcrumb"><span>Content Hub</span></div><span class="eyebrow">Property journal</span><h1>บทความและ Area Guide</h1><p>เนื้อหาที่ช่วยอ่านทำเล เงื่อนไข และการเตรียมทรัพย์ โดยแยก index ออกจาก detail ชัดเจน</p></div></section><section class="section"><div class="container"><div class="article-grid">${data.articles.map((a, i) => `<article class="article-card" data-owner="BO"><a href="#/article/${i === 0 ? "charoen-nakhon" : i === 1 ? "rental-checklist" : "owner-preparation"}"><div class="article-card__media"><img src="${a.image}" alt="${a.title}" /></div><div class="article-card__body"><span class="article-card__category">${a.category}</span><h2>${a.title}</h2><p>${a.excerpt}</p><small>${a.read}</small></div></a></article>`).join("")}</div></div></section>`);
  }

  function article(slug = "charoen-nakhon") {
    const meta = slug === "rental-checklist" ? ["PROPERTY NOTE", "Checklist ก่อนตัดสินใจเช่าคอนโด", "ตัวอย่างบทความเชิงปฏิบัติสำหรับผู้เช่า"] : slug === "owner-preparation" ? ["OWNER GUIDE", "เตรียมทรัพย์ให้พร้อมขายหรือปล่อยเช่า", "ตัวอย่างเนื้อหาสำหรับเจ้าของทรัพย์"] : ["Bangkok area guide · Demo", "เจริญนคร: จังหวะใหม่ของการอยู่ริมแม่น้ำ", "ตัวอย่างบทความสองภาษาเพื่อแสดง Typography, SEO content structure และการเชื่อมไปยังทรัพย์ที่เกี่ยวข้อง"];
    return page("article", `<section class="page-hero" data-owner="BO"><div class="container"><div class="breadcrumb"><a href="#/content">บทความ</a><span>Detail</span></div><span class="eyebrow">${meta[0]}</span><h1>${meta[1]}</h1><p>${meta[2]}</p></div></section>
      <section class="section"><div class="container article-layout"><article class="article-body" data-owner="BO"><p class="lede">จากย่านชุมชนริมน้ำสู่หนึ่งใน Living District ที่มีทั้งระบบขนส่ง พื้นที่สร้างสรรค์ และโครงการที่อยู่อาศัยหลากหลาย</p><img src="https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=1500&q=86" alt="กรุงเทพฯ ภาพประกอบสาธิต" />
        <h2 id="character">เสน่ห์ที่ไม่ได้มีเพียงวิวแม่น้ำ</h2><p>เจริญนครมีบรรยากาศที่ซ้อนกันระหว่างชุมชนเดิม โรงแรม ร้านอาหาร และที่อยู่อาศัยสมัยใหม่ การเลือกทรัพย์จึงควรดูมากกว่าระยะจากรถไฟฟ้า แต่รวมถึงเส้นทางเข้าออก ช่วงเวลาการจราจร และรูปแบบพื้นที่ส่วนกลางด้วย</p>
        <blockquote class="article-pullquote">พื้นที่ที่ดีไม่จำเป็นต้องตอบทุกคน แต่ควรตอบวิถีชีวิตของคนที่จะอยู่ได้อย่างชัดเจน</blockquote>
        <h2 id="travel">การเดินทางและจังหวะชีวิต</h2><p>รถไฟฟ้าสายสีทองช่วยเชื่อมต่อย่านกับสถานีหลัก ขณะที่เรือโดยสารยังเป็นอีกทางเลือกหนึ่ง ผู้ที่เดินทางด้วยรถยนต์ควรพิจารณาทั้งเส้นทางสาทรและวงเวียนใหญ่ตามช่วงเวลาที่ใช้งานจริง</p>
        <h2 id="choose">เลือกทรัพย์แบบไหน</h2><p>คอนโดริมแม่น้ำเหมาะกับผู้ให้ความสำคัญกับวิวและพื้นที่ส่วนกลาง ขณะที่โครงการในซอยย่อยอาจให้ความเป็นส่วนตัวและราคาที่ต่างออกไป เปรียบเทียบค่าใช้จ่ายรวม เงื่อนไขสัตว์เลี้ยง และแผนพัฒนาพื้นที่ก่อนตัดสินใจ</p>
        <div class="cta-panel"><div class="cta-panel__inner"><div><h2>ลองดูทรัพย์ในโซนเจริญนคร</h2><p>Search landing page จะใช้ query ที่ดูแลจาก Backoffice ไม่สร้างหน้าดัชนีจากทุก filter อัตโนมัติ</p></div><a class="button button--gold" href="#/search">ดูทรัพย์ที่เกี่ยวข้อง</a></div></div>
      </article><aside class="article-sidebar" data-owner="SYSTEM"><span class="eyebrow">On this page</span><h3>สารบัญ</h3><button class="toc-link" data-action="scroll-section" data-target="character">เสน่ห์ของพื้นที่</button><button class="toc-link" data-action="scroll-section" data-target="travel">การเดินทาง</button><button class="toc-link" data-action="scroll-section" data-target="choose">เลือกประเภททรัพย์</button><div class="mini-note">Canonical, hreflang และ Article schema สร้างโดยระบบ ไม่ให้ Editor แก้กลไกเอง</div></aside></div></section>`);
  }

  function seoLanding() {
    const items = data.properties.filter((p) => p.available).slice(0, 3);
    return page("search", `<section class="page-hero" data-owner="BO"><div class="container"><div class="breadcrumb"><span>SEO Landing</span><span>Bangkok</span></div><span class="eyebrow">Governed landing page · Demo</span><h1>อสังหาริมทรัพย์ในกรุงเทพฯ</h1><p>Landing Page นี้ถูกสร้างและ Publish โดย Admin จาก query definition ที่อนุมัติ ไม่สร้าง index จากทุก filter อัตโนมัติ</p></div></section><section class="section"><div class="container"><div class="seo-governance" data-owner="SYSTEM"><div><small>Canonical</small><strong>/th/property/bangkok</strong></div><div><small>Hreflang</small><strong>th-TH · en-TH</strong></div><div><small>Robots</small><strong>index เมื่อผ่าน Publication Gate</strong></div><div><small>Schema</small><strong>CollectionPage + ItemList</strong></div></div><div class="property-grid">${items.map(UI.propertyCard).join("")}</div></div></section>`);
  }

  function legal(type) {
    const labels = { privacy: "Privacy Notice", cookies: "Cookie Policy", terms: "Terms of Use" };
    return page("", `<section class="page-hero" data-owner="PENDING"><div class="container"><span class="eyebrow">Legal placeholder</span><h1>${labels[type] || "Legal document"}</h1><p>หน้านี้มีไว้แสดงตำแหน่งและ publication flow เท่านั้น เนื้อหากฎหมายต้องได้รับการตรวจและอนุมัติก่อน Production</p></div></section><section class="section"><div class="container--narrow"><div class="state-panel" data-owner="PENDING"><h2>Pending legal review</h2><p>ต้องระบุ owner, version, effective date, lawful basis/ประเภท cookie หรือ disclaimer ที่เกี่ยวข้อง</p><a class="button button--navy" href="#/contact">ติดต่อบริษัท</a></div></div></section>`);
  }

  function contact() {
    return page("contact", `<section class="page-hero"><div class="container"><div class="breadcrumb"><span>หน้าหลัก</span><span>ติดต่อเรา</span></div><span class="eyebrow">Start a conversation</span><h1>บอกเราได้เลย<br />ว่ากำลังมองหาอะไร</h1><p>สำหรับผู้สนใจทรัพย์ เจ้าของที่อยากฝากขาย/เช่า หรือ Agent ที่ต้องการร่วมงาน แบบฟอร์มนี้ขอเฉพาะข้อมูลที่จำเป็น</p></div></section>
      <section class="section section--ivory"><div class="container contact-layout"><div><span class="eyebrow">Direct contact</span><h2>เลือกช่องทางที่สะดวก</h2><p class="lede">ข้อมูลติดต่อด้านล่างเป็น Demo และต้องแทนด้วยข้อมูลจริงที่อนุมัติก่อน Production</p><div class="contact-options" data-owner="BO"><button class="contact-option" data-action="line-demo"><strong>LINE Official Demo</strong><span>${data.company.line} · เหมาะกับการคุยอย่างรวดเร็ว</span></button><a class="contact-option" href="mailto:${data.company.email}"><strong>Email</strong><span>${data.company.email}</span></a><div class="contact-option"><strong>เวลาทำการ Demo</strong><span>${data.company.hours}</span></div></div></div>
      <form class="form-card" data-action="submit-inquiry" data-owner="BO"><span class="eyebrow">Callback form</span><h2>ให้เราติดต่อกลับ</h2><p class="muted">ไม่มีช่องอัปโหลดรูปหรือเอกสาร เพื่อลดความยุ่งยากและข้อมูลส่วนบุคคลที่ไม่จำเป็น</p><div class="form-grid"><div class="form-field form-field--wide"><span class="field-label">ติดต่อเรื่องอะไร</span><div class="radio-cards"><div class="radio-card"><input id="topic-search" type="radio" name="topic" value="ค้นหาทรัพย์" checked /><label for="topic-search">ค้นหาทรัพย์</label></div><div class="radio-card"><input id="topic-owner" type="radio" name="topic" value="ฝากทรัพย์" /><label for="topic-owner">ฝากขาย / เช่า</label></div><div class="radio-card"><input id="topic-agent" type="radio" name="topic" value="Co-broker" /><label for="topic-agent">Agent / Co-broker</label></div></div></div><div class="form-field"><label for="contact-name">ชื่อ <span class="required">*</span></label><input class="input" id="contact-name" name="name" required /></div><div class="form-field"><label for="contact-phone">เบอร์โทร <span class="required">*</span></label><input class="input" id="contact-phone" name="phone" inputmode="tel" required /></div><div class="form-field form-field--wide"><label for="contact-message">รายละเอียดเพิ่มเติม</label><textarea class="textarea" id="contact-message" name="message" placeholder="เช่น สนใจคอนโด 2 ห้องนอน ย่านสาทร งบประมาณ..."></textarea></div><div class="form-field form-field--wide"><label class="consent-row"><input type="checkbox" required /> <span>ฉันรับทราบ Privacy Notice สำหรับการติดต่อกลับ <span class="required">*</span></span></label><label class="consent-row"><input type="checkbox" /> <span>ยินยอมรับข่าวสารและบทความ (ไม่บังคับ และแยกจากการติดต่อกลับ)</span></label></div><div class="form-field form-field--wide"><button class="button button--navy button--block" type="submit">ส่งข้อมูลให้ติดต่อกลับ</button><p class="fineprint" style="margin-top:10px">การส่งแบบฟอร์มไม่ใช่การจอง และไม่ยืนยันว่าทรัพย์ยังว่างอยู่</p></div></div></form></div></section>`);
  }

  function notFound() {
    return page("", `<section class="section"><div class="container--narrow empty-state"><div class="empty-state__icon">46</div><h1 style="font-size:3rem">ไม่พบหน้าที่ต้องการ</h1><p class="muted">เส้นทางนี้ไม่ได้อยู่ใน Prototype</p><a class="button button--navy" href="#/home">กลับหน้าหลัก</a></div></section>`);
  }

  window.PublicViews = { home, search, property, compare, collection, about, services, portfolio, caseStudy, contentHub, article, seoLanding, legal, contact, notFound };
})();
