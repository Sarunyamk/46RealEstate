# 46 Real Estate Domain Language

คำศัพท์กลางสำหรับเว็บไซต์บริษัทและระบบค้นหาอสังหาริมทรัพย์ของ 46 Real Estate เพื่อให้ธุรกิจ ทีมออกแบบ นักพัฒนา และ Agent ใช้ความหมายเดียวกัน

## Website Areas

**Corporate Portfolio**:
ส่วนของเว็บไซต์ที่นำเสนอข้อมูลบริษัท บริการ ความน่าเชื่อถือ และผลงานของ 46 Real Estate โดยไม่ใช่พื้นที่ประกาศทรัพย์
_Avoid_: Company Listing, Marketplace

**Case Study**:
ผลงานที่ผ่านการอนุมัติให้นำเสนอใน **Corporate Portfolio** โดยอธิบายโจทย์ บริการ และผลลัพธ์จริง และไม่จำเป็นต้องเชื่อมกับ **Listing** ที่เปิดให้บริการ
_Avoid_: Listing, Invented Portfolio Item

**Content Hub**:
ส่วนเนื้อหาสองภาษาสำหรับบทความ ข่าวสาร คู่มือธุรกรรม และ Area Guide ซึ่งสนับสนุนความรู้ ความน่าเชื่อถือ และ SEO ของเว็บไซต์
_Avoid_: Corporate Portfolio, Property Discovery

**SEO Landing Page**:
หน้าสองภาษาที่สร้างและดูแลอย่างตั้งใจสำหรับเจตนาค้นหาที่มีคุณค่า เช่น ธุรกรรม ประเภททรัพย์ และทำเล โดยมีเนื้อหาเฉพาะและไม่ใช่ผลลัพธ์จาก Filter ทั่วไป
_Avoid_: Filter Result, Internal Search Result

**Property Discovery**:
ส่วนสาธารณะของเว็บไซต์ที่ผู้เข้าชมใช้ค้นหาและดู **Listing** สำหรับขาย เช่า หรือเซ้ง ซึ่ง 46 Real Estate เป็นผู้ตรวจสอบและควบคุมการเผยแพร่
_Avoid_: Marketplace, Agent Portal

**Demo Prototype**:
เว็บไซต์สาธิตที่ใช้ทบทวนหน้าตา เส้นทางผู้ใช้ และขอบเขต Feature ก่อนพัฒนา Production โดยข้อมูลและพฤติกรรมไม่ถือเป็นระบบจริง
_Avoid_: Production Website, Staging Environment

**Project Guide**:
คู่มือภายในสำหรับรวบรวมการตัดสินใจ ข้อมูลที่ต้องจัดเตรียม วิธีใช้งาน และความพร้อมก่อนเปิดระบบ โดยต้องปรับให้ตรงกับระบบเวอร์ชันปัจจุบัน
_Avoid_: Demo Prototype, Production Back Office

## Property and Listings

**Property**:
อสังหาริมทรัพย์หนึ่งรายการที่บริษัทรับให้บริการ เช่น บ้าน ห้องคอนโดที่รับฝากเดี่ยว ที่ดิน หรืออพาร์ตเมนต์ทั้งอาคาร โดยอาจเสนอทั้งทรัพย์หรือแบ่งเป็น **Unit** ที่ทำธุรกรรมแยกกันได้ ห้องคอนโดที่รับฝากเดี่ยวเป็น Property ของตัวเอง ไม่จำเป็นต้องมีทรัพย์อาคารแม่
_Avoid_: บ้าน, ห้องเช่า เมื่อกล่าวถึงทรัพย์โดยรวม

**Unit**:
ส่วนย่อยของ **Property** ที่บริษัทจัดการเป็นทรัพย์ใหญ่และสามารถขาย ให้เช่า หรือเซ้งแยกจากส่วนอื่นได้ เช่น ห้องเช่าภายในอพาร์ตเมนต์ที่รับดูแลทั้งอาคาร ความเป็นห้องเพียงอย่างเดียวไม่ได้ทำให้ทรัพย์ที่รับฝากเดี่ยวเป็น Unit
_Avoid_: Property เมื่อต้องแยกความสัมพันธ์ระหว่างทั้งอาคารกับรายห้อง

**Listing**:
ข้อเสนอทางธุรกิจของ **Property** หรือ **Unit** สำหรับธุรกรรมประเภทใดประเภทหนึ่ง ได้แก่ **Sale Listing**, **Rental Listing** หรือ **Transfer Listing** ซึ่งอาจอยู่ระหว่าง Draft หรือเผยแพร่สู่สาธารณะ และทรัพย์เดียวกันอาจมีหลายประเภทข้อเสนอพร้อมกัน
_Avoid_: Property เมื่อต้องการกล่าวถึงตัวประกาศหรือข้อเสนอทางการตลาด

**Sale Listing**:
**Listing** ที่เสนอขายกรรมสิทธิ์หรือสิทธิใน **Property** แก่ผู้ซื้อ
_Avoid_: Buy Listing

**Buy Journey**:
เส้นทางของ **Visitor** ที่ต้องการซื้อ **Property** และค้นหาจาก **Sale Listing** โดยคำว่า “ซื้อ” เป็นมุมมองของผู้ค้นหา ไม่ใช่ **Listing** อีกประเภทหนึ่ง
_Avoid_: Buy Listing, Purchase Listing

**Rental Listing**:
**Listing** ที่เสนอให้ผู้เช่าใช้ **Property** ตามระยะเวลาและเงื่อนไขการเช่า โดยไม่มีการโอนกรรมสิทธิ์
_Avoid_: Lease Sale

**Transfer Listing**:
**Listing** สำหรับการเซ้งหรือโอนสิทธิที่เกี่ยวข้องกับสถานที่ สัญญาเช่า ธุรกิจ หรือทรัพย์สินประกอบ ตามขอบเขตที่ระบุในแต่ละประกาศ
_Avoid_: Sale Listing, Rental Listing

## People

**Visitor**:
บุคคลทั่วไปที่เข้าชม **Corporate Portfolio** หรือ **Property Discovery** โดยไม่ต้องมีบัญชีผู้ใช้
_Avoid_: User เมื่อยังไม่มีบัญชีหรือบทบาทในระบบ

**External Agent**:
นายหน้าอสังหาริมทรัพย์ภายนอกที่เข้าดู **Listing** และติดต่อ 46 Real Estate เพื่อร่วมงานหรือทำ Co-broker โดยยังไม่มีบัญชีหรือ Dashboard ใน MVP
_Avoid_: Admin, Content Editor

**Internal User**:
บุคลากรของ 46 Real Estate ที่มีบัญชีสำหรับเข้า Back Office และได้รับสิทธิ์ตามบทบาท Superadmin, Admin, Manager/Back Office หรือ Agent
_Avoid_: Visitor, External Agent

**Superadmin**:
**Internal User** ผู้ควบคุมความสามารถทั้งหมดของระบบ รวมถึง Technical Integration และการคุ้มครองขอบเขตสิทธิ์ Superadmin โดยไม่หมายถึงการแก้ Source Code หรือ Database Schema ผ่าน Back Office
_Avoid_: Admin, System Developer

**Admin**:
**Internal User** ซึ่งเป็นเจ้าของหรือผู้บริหารบริษัทที่จัดการข้อมูลธุรกิจ ผู้ใช้ บทบาท และโครงสร้างข้อมูลทรัพย์ที่ปรับได้ แต่ไม่สามารถแก้บัญชีหรือมอบสิทธิ์ Superadmin และไม่จัดการ Technical Integration
_Avoid_: Superadmin, Manager/Back Office

**Manager/Back Office**:
**Internal User** ที่สร้าง แก้ไข เผยแพร่ ยกเลิกการเผยแพร่ และเก็บถาวร **Property** กับ **Listing** รวมถึงราคา สถานะ Hot Property และ Responsible Agent ตามสิทธิ์ที่ได้รับ
_Avoid_: Admin, Agent

**Agent**:
**Internal User** ที่เข้าดูข้อมูลทรัพย์ใน Back Office และอาจเป็น **Listing Assignee** แต่ไม่มีสิทธิ์สร้าง แก้ไข ลบ หรือเผยแพร่ **Listing**
_Avoid_: External Agent, Manager/Back Office

## Inquiries

**Inquiry**:
คำขอให้ 46 Real Estate ติดต่อกลับซึ่งเก็บชื่อ เบอร์โทร ข้อความ และบริบทของหน้าไว้แบบสั้น โดยไม่ถือเป็นการจอง ดีล หรือรายการใน CRM
_Avoid_: Lead Pipeline, Booking, Deal, Listing

**Conversion Event**:
การกระทำที่ใช้วัดผลเว็บไซต์ เช่น เปิด **Listing**, ใช้ Filter, กดติดต่อ, ส่งแบบฟอร์ม หรือบันทึก Favorite โดยไม่รวมข้อมูลส่วนบุคคลของ **Inquiry**
_Avoid_: Inquiry Payload, Personal Data

**Audit Event**:
บันทึกแบบต่อเนื่องของการกระทำสำคัญโดย **Internal User** เช่น เปลี่ยนราคา สถานะ สิทธิ์ การเผยแพร่ หรือการส่งออกข้อมูล ซึ่งระบุผู้กระทำ เวลา และผลลัพธ์เพื่อการตรวจสอบย้อนหลัง
_Avoid_: Application Log, Analytics Event

**Property Submission**:
ประเภทของ **Inquiry** สำหรับขอให้บริษัทติดต่อกลับเรื่องฝากขาย ฝากเช่า หรือฝากเซ้ง โดยไม่รับรูป เอกสาร หรือรายละเอียดทรัพย์แบบเต็มผ่านแบบฟอร์ม
_Avoid_: Listing, Self-published Listing

**Property Requirement**:
ประเภทของ **Inquiry** สำหรับขอให้บริษัทติดต่อกลับเรื่อง **Property** ที่ผู้ซื้อหรือผู้เช่ากำลังค้นหา
_Avoid_: Booking, Property Submission

**LINE Contact**:
ช่องทางที่เปิดการสนทนากับ LINE Official Account ของบริษัทโดยตรง ซึ่งไม่ถือว่าข้อมูลการสนทนาถูกบันทึกเป็น **Inquiry** ใน Back Office โดยอัตโนมัติ
_Avoid_: Inquiry Form, Synchronized LINE Inquiry

## Listing Lifecycle

**Closed Listing**:
**Listing** ที่ไม่พร้อมให้ทำธุรกรรมต่อแล้ว เช่น ขายแล้ว เช่าแล้ว หรือเซ้งแล้ว จึงไม่ปรากฏในผลค้นหาแต่หน้าเดิมยังแจ้งสถานะและแนะนำรายการใกล้เคียงได้
_Avoid_: Deleted Listing, 404 Listing

**Bilingual Publication**:
กฎที่กำหนดให้เนื้อหาภาษาไทยและอังกฤษผ่านการตรวจสอบครบทั้งคู่ก่อนเผยแพร่ โดยคำแปลอัตโนมัติเป็นได้เพียง Draft
_Avoid_: Automatic Translation, Language Fallback Publication

**Publication Status**:
สถานะที่บอกว่า **Listing** อยู่ระหว่างจัดทำ ตรวจสอบ เผยแพร่ ยกเลิกการเผยแพร่ หรือเก็บถาวร โดยไม่บอกว่าธุรกรรมของทรัพย์สำเร็จแล้วหรือไม่
_Avoid_: Transaction Status, Availability Status

**Transaction Status**:
สถานะความพร้อมทางธุรกิจของ **Listing** เช่น พร้อมให้บริการ อยู่ระหว่างตกลง ขายแล้ว เช่าแล้ว เซ้งแล้ว หรือถอนออก โดยไม่บอกว่าหน้าเว็บถูกเผยแพร่อยู่หรือไม่
_Avoid_: Publication Status

**Listing Assignee**:
เจ้าหน้าที่หรือ Agent ภายใน 46 Real Estate ที่ดูแล **Listing** และสามารถเลือกแสดงเป็นผู้ติดต่อบนหน้าประกาศได้ โดยไม่ใช้เพื่อคำนวณยอดขายหรือค่าตอบแทน
_Avoid_: Property Owner, External Agent

**Listing Creator**:
**Internal User** ผู้สร้าง **Listing** ครั้งแรก ซึ่งเก็บไว้สำหรับการตรวจสอบย้อนหลังแม้ภายหลังจะเปลี่ยน **Listing Assignee**
_Avoid_: Listing Assignee, Property Owner

## Property Information

**Property Type**:
หมวดที่อธิบายลักษณะของ **Property** และกำหนดชุดข้อมูลเฉพาะที่เกี่ยวข้อง เช่น คอนโดมิเนียม ที่ดิน อาคารพาณิชย์ หรืออพาร์ตเมนต์
_Avoid_: Listing Type, Transaction Type

**Core Property Field**:
ข้อมูลคงรูปของ **Property** หรือ **Unit** ที่ระบุ identity, hierarchy และข้อเท็จจริงหลัก เช่น รหัส ประเภท ความสัมพันธ์โครงการ/อาคาร พื้นที่มาตรฐาน ทำเล และสถานะของตัวทรัพย์ ราคา Publication Status, Transaction Status และ Listing Assignee เป็นข้อมูลของ **Listing** ไม่ใช่ Core Property Field
_Avoid_: Property Attribute Definition

**Property Attribute Definition**:
คำจำกัดความของข้อมูลเฉพาะประเภททรัพย์ เช่น ชื่อสองภาษา ชนิดข้อมูล ความจำเป็น หน่วย ตัวเลือก **Property Type** ที่ใช้ และการอนุญาตให้แสดง กรอง หรือเปรียบเทียบ
_Avoid_: Core Property Field, Database Column

**Property Attribute Value**:
ค่าที่ **Property** หรือ **Unit** กรอกตาม **Property Attribute Definition** และต้องผ่าน validation ของ definition เวอร์ชันที่เกี่ยวข้อง
_Avoid_: Unvalidated Metadata, Free-form Schema

**Property Type Group**:
กลุ่มระดับบนของ **Property Type** ได้แก่ Residential, Building/Investment, Commercial, Industrial, Hospitality, Land และ Other เพื่อช่วยจัดหมวดและนำทางโดยไม่แทนประเภททรัพย์จริง
_Avoid_: Property Type, Transaction Type

**Public Location**:
ข้อมูลทำเลที่เปิดเผยบนเว็บไซต์ เช่น โครงการ พื้นที่ เขตหรืออำเภอ จังหวัด สถานที่ใกล้เคียง และตำแหน่งโดยประมาณ โดยไม่รวมเลขห้องหรือข้อมูลเจ้าของ
_Avoid_: Private Address, Exact Unit Address

**Private Address**:
ที่อยู่และรายละเอียดตำแหน่งจริงซึ่งเปิดให้เฉพาะเจ้าหน้าที่ที่มีสิทธิ์ และไม่เผยแพร่บนหน้าเว็บไซต์โดยอัตโนมัติ
_Avoid_: Public Location

**Canonical Area**:
ค่าพื้นที่มาตรฐานของ **Property** หรือ **Unit** ในหน่วยตารางเมตร ซึ่งสามารถแสดงเป็นไร่–งาน–ตารางวาสำหรับที่ดินได้โดยไม่สร้างค่าพื้นที่อีกชุดที่ขัดแย้งกัน
_Avoid_: Display Area, Free-text Area

## Discovery Features

**Compare Feature**:
ความสามารถใน MVP สำหรับเปรียบเทียบราคา พื้นที่ และ **Property Attribute Value** ที่กำหนดให้เปรียบเทียบได้ของหลาย **Listing**
_Avoid_: Market Valuation, External Price Comparison

## Rental Scope

**Long-term Rental**:
การเช่าอสังหาริมทรัพย์แบบรายเดือนหรือระยะยาวที่ 46 Real Estate ทำหน้าที่นายหน้า โดยไม่รวมการจองที่พักรายวันและระบบ Booking
_Avoid_: Short Stay, Hotel Booking

## Geography

**Primary Service Area**:
กรุงเทพมหานครและปริมณฑล ซึ่งเป็นพื้นที่เน้นในระยะแรกโดยไม่จำกัดความสามารถของระบบในการรองรับ **Property** ทั่วประเทศไทย
_Avoid_: Supported Area หากทำให้เข้าใจว่าพื้นที่อื่นลงประกาศไม่ได้

**Geographic Area**:
ขอบเขตพื้นที่ที่มีชื่อและลำดับชั้น เช่น จังหวัด เขต/อำเภอ แขวง/ตำบล หรือย่าน สำหรับจัดหมวดและค้นหา **Property**
_Avoid_: Location Text, Free-form Area

**Point of Interest (POI)**:
สถานที่ที่มีชื่อและตำแหน่งซึ่งเกี่ยวข้องกับการค้นหา **Property** เช่น สถานีรถไฟฟ้า โรงเรียน มหาวิทยาลัย โรงพยาบาล ห้าง สวน หรือย่านธุรกิจ
_Avoid_: Nearby Text, Landmark String

**Transit Station**:
**Point of Interest** ประเภทสถานีขนส่งสาธารณะ ซึ่งสัมพันธ์กับสายการเดินทางหนึ่งสายหรือมากกว่า
_Avoid_: BTS Flag, MRT Flag, Station Text

**Nearby Place Relation**:
ความสัมพันธ์ระหว่าง **Project** หรือ **Property** กับ **Point of Interest** ที่บอกระยะทางและความสดใหม่ของการคำนวณ
_Avoid_: Near BTS Boolean, Nearby Description

**Approximate Distance**:
ระยะห่างโดยประมาณที่คำนวณจากตำแหน่งสองจุดและต้องแสดงให้ผู้ใช้ทราบว่าไม่ใช่ระยะเดินทางจริง
_Avoid_: Walking Distance, Exact Distance

**Discovery Collection**:
กลุ่ม **Listing** ที่คัดด้วยกฎหรือจัดด้วยคนเพื่อช่วยค้นหาตามทำเลหรือไลฟ์สไตล์ เช่น ใกล้ BTS, Pet Friendly หรือพร้อมเข้าอยู่
_Avoid_: Hard-coded Homepage Category, Search Category
