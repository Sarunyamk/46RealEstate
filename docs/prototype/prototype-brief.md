# Full Interactive HTML Prototype Brief

> Status: Implemented in [`../../prototype/`](../../prototype/) · Review complete, revision required · See [`product-review.md`](./product-review.md) · 2026-12-02

## Objective

สร้าง Prototype ที่ทำให้ Product Owner เห็น Public Website และ Back Office flow ก่อน Production Code โดยทดสอบความเข้าใจ Feature, Visual Direction, Responsive, Motion, Empty/Error states และสิ่งที่แก้ผ่าน Back Office

Prototype เป็น Demo ไม่เชื่อม Production API/Database และไม่ใช่แหล่ง Requirement ที่เหนือกว่า SRS

## Visual Direction

- Modern Editorial Luxury
- Deep navy + muted gold + warm neutral surfaces
- premium but approachable; ไม่สื่อว่าบริษัทรับเฉพาะ luxury property
- strong property photography, refined typography, generous whitespace
- purposeful motion: hero reveal, card hover, gallery transitions, content rhythm
- no scroll hijacking, intrusive cursor, autoplay video or heavy 3D
- fully responsive from 360px through wide desktop
- reduced-motion mode

## Prototype-wide Controls

- Thai/English switch
- Desktop/tablet/mobile viewport switch or responsive browser behavior
- Reduced Motion toggle/demo
- Content Ownership Overlay toggle
- Demo-data badge
- State switcher for Loading, Empty, Error, Closed and Permission states where useful

## Public Routes and States

### Home

- Hero + search
- Buy/Rent/Transfer entries
- Hot Property carousel
- Discovery Collections: near transit, education, pet friendly, ready to move, family/luxury/investment examples
- Property type exploration
- Featured/new listings
- company/services/portfolio teasers
- latest articles/area guides
- owner/agent contact CTA

### Search Results

- keyword/location input
- transaction/type/location/price/bed/bath/area/furnishing/pet/move-in/nearby POI filters
- typed location suggestions and quick collection chips
- dynamic type-specific filters
- sort/pagination/result count
- mobile filter drawer
- loading/empty/error states
- favorites/compare selection
- no map-search mode in MVP

### Listing Detail

- gallery/lightbox/floor plan
- price and transaction terms
- attributes/amenities
- approximate Leaflet map with visible attribution
- nearby places
- POI category, approximate distance and calculation-method label
- custom video poster
- Responsible Agent/company fallback
- phone/Email/LINE/Inquiry
- Favorite/Share/Compare
- Related Listings
- Closed Listing alternative state

### Compare

- up to four listings, same transaction type
- common core fields and comparable dynamic attributes
- remove item and unavailable-item state
- mobile horizontal/table layout behavior

### Corporate and Content

- About, Services
- Portfolio index + Case Study
- Content Hub index + Article/Area Guide
- SEO Landing Page example
- Contact, Property Submission and Partner Inquiry
- Privacy/Cookie/Terms placeholders clearly marked pending legal content

## Back Office Prototype

### Dashboard

Property/Listing counts, drafts, published, closed, hot-property status, recent changes and import status. No sales/commission dashboard.

### Property List

Search/filter/status/type/project/assignee, bulk selection where safe, create, import CSV, export and archive.

### Property Editor

- Project/Building/Property/Unit hierarchy
- core fields
- dynamic attributes generated from template
- public/private location
- private property contact
- Drive media source and import state
- localized content
- Listing tabs for sale/rent/transfer
- preview/publish/status
- Responsible Agent
- audit/history panel

### Property Schema

Admin/Manager view for Property Type, Attribute Definition, options, validation, visible/filterable/comparable and deprecation.

### Location and POI

Geographic Area/POI list, transit line/station identity, coordinates, source/verification state, Project/Property nearby preview and recalculate/review action.

### Discovery Collections

Manual/Dynamic mode, localized content, approved rule builder, result preview, placement/order/schedule and publication state.

### Hot Property

Select, order, schedule and invalid-state removal.

### CSV Import

Download template, select file, preview rows, validation errors, confirm and result.

### Content Editor

Representative Home section, Case Study and Article editor with bilingual/SEO/preview states.

### User and Role

Representative Admin user list, activate/deactivate/reactivate and protected Superadmin state.

### Inquiry Inbox

Lightweight list/detail/status only; no assignment or CRM pipeline.

## Content Ownership Overlay

Every meaningful prototype region exposes:

- ownership category: Back Office / System / Code / Pending Business Input
- editing role
- source entity/field
- whether localized
- whether Preview/Publish is required
- relevant validation or automation

The canonical matrix is [Content Control Matrix](./content-control-matrix.md).

## Demo Data

- Use representative Thailand property types and Bangkok/perimeter locations
- Label all names/agents/contacts/prices as Demo
- Do not use real company registration, awards, testimonials or legal copy unless supplied
- Include sale/rent/transfer, whole building/unit, land, closed and incomplete draft examples

## Acceptance

- All routes/states above are navigable without dead ends
- User can complete core public journeys in desktop and mobile layouts
- Overlay accurately maps editable/system/code-owned content
- Motion remains usable with reduced motion and does not conceal content
- Prototype exposes unresolved brand/legal/provider inputs rather than inventing them
- Product Owner can approve, reject or annotate each major page/flow before production build
