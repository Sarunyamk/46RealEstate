# Content Control Matrix

Legend:

- **BO** — editable through Back Office
- **System** — generated from rules/data; not freely editable
- **Code** — design/behavior change requires implementation
- **Pending** — requires approved business/legal/provider input

## Public Website

| UI area | Owner | Back Office location / source | Default editor | Notes |
| --- | --- | --- | --- | --- |
| Logo/brand name | BO + Pending | Site Settings / Brand | Admin | Asset requires approval |
| Header navigation structure | Code | Route/navigation config | Developer | Labels localized through controlled content |
| Header contact/LINE | BO | Site Settings / Contact | Admin | Validated URLs/numbers |
| Home Hero copy/media | BO | CMS / Home / Hero | Admin/Content-capable Manager | Bilingual review/preview |
| Home primary search behavior | Code + System | Search contract | Developer | Labels controlled; logic not CMS-defined |
| Transaction entry cards | System + BO | Transaction taxonomy + CMS copy | Admin | Types fixed to sale/rent/transfer |
| Property type cards | BO + System | Property Type definitions | Admin/Manager with effective schema capability | Manager receives the capability by default; Admin may revoke it individually |
| Hot Property items/order/schedule | BO | Listings / Hot Property | Manager | Auto-removes invalid listings |
| Discovery Collections | BO + System | Collection definition + published search projection | Manager/Admin | Manual or approved dynamic rules |
| Listing cards | System | Published Listing projection | Manager supplies data | Layout Code-owned |
| Company intro/services | BO | CMS / About, Services | Admin | No invented claims |
| Portfolio teaser/case studies | BO | CMS / Portfolio | Admin | Approved evidence only |
| Latest articles/area guides | System | Published Content Hub items | Admin supplies content | Selection may be automatic/manual config |
| Footer contact/legal links | BO + Pending | Site Settings + CMS legal pages | Admin | Legal copy pending review |
| Cookie banner categories/copy | BO + Pending | Privacy Settings | Admin/Privacy owner | Behavior Code-owned |

## Search and Listing

| UI area | Owner | Source | Editor | Notes |
| --- | --- | --- | --- | --- |
| Search filters | System | Core fields + Attribute Definitions | Admin schema; Developer core | Dynamic filter flag controls inclusion |
| Filter layout/interaction | Code | UI | Developer | Not freely rearranged by CMS |
| Result count/sort/pagination | System | Search API | None | URL-driven |
| Property title/description | BO | Listing Translation | Manager | Thai/English required |
| Price/terms/status | BO + System | Listing + transaction terms | Manager | Validated workflow |
| Gallery/cover/floor plan | BO + System | Media assets/order | Manager | Drive import then CDN |
| Amenities/dynamic attributes | BO | Property values/definitions | Manager/Admin schema | Validated by definition |
| Public location/map marker | BO + System | Public Location | Manager | Map renderer Code/provider config |
| Nearby POI identity/source | BO + System | Point of Interest master | Manager/Admin | Stable code; verified source |
| Approximate distance | System | Project/Property coordinates + POI coordinates | None | Labelled approximate; recalculable |
| Private address | BO private | Property private data | Manager/Admin | Never public |
| Responsible Agent | BO | Listing Assignee + Agent Profile | Manager/Admin | Agent cannot edit listing |
| Agent public contact visibility | BO | Agent Profile visibility | Admin | Company fallback System-generated |
| Related listings | System | Ranking rules/search projection | None | Code-owned algorithm |
| Favorite/Compare | Code + local browser | Client state | User | No Back Office record |
| Canonical/hreflang/robots | System | SEO policy + entity state | None | Editors cannot inject code |
| SEO title/description/slug/OG | BO governed | Listing/Content SEO fields | Admin/Manager by capability | Mechanics System-owned |
| Closed message/alternatives | System + BO copy | Status + system translations | Admin controls shared copy | Listing cannot override lifecycle rule |

## Forms and Inquiry

| UI area | Owner | Source | Editor | Notes |
| --- | --- | --- | --- | --- |
| Form title/helper copy | BO | CMS/system copy | Admin | Localized |
| Name/phone/message fields | Code | Inquiry contract | Developer | Fixed MVP minimal fields |
| Inquiry type/context | System | Current route/listing | None | Hidden/visible summary as appropriate |
| Privacy Notice | BO + Pending | Legal content/version | Admin/Privacy owner | Legal approval required |
| Marketing Consent | BO + Pending | Consent policy/version | Admin/Privacy owner | Optional, never prechecked |
| Success/reference message | System + BO copy | Inquiry result + translations | Admin copy | Must say not a booking |
| Inquiry status | BO | Inquiry Inbox | Manager/Admin | New/Contacted/Closed/Spam only |

## Corporate Content

| UI area | Owner | Source | Editor |
| --- | --- | --- | --- |
| About/vision/history | BO + Pending | CMS About | Admin |
| Service pages | BO | CMS Services | Admin |
| Case Studies | BO + Pending | CMS Portfolio | Admin |
| Articles/Area Guides | BO | Content Hub | Admin/Content capability |
| SEO Landing Pages | BO governed | Landing Page CMS + query definition | Admin |
| Organization structured data | System + Pending | Site Settings | Admin supplies facts; System renders |

## Back Office

| Area | Owner | Editable by | Notes |
| --- | --- | --- | --- |
| User/ordinary role status | BO | Superadmin/Admin | Cannot alter Superadmin boundary |
| Technical integrations/secrets | BO restricted | Superadmin | Never exposed to ordinary Admin |
| Property Type/Attribute Definition | BO | Admin/Manager with effective schema capability | Manager receives the capability by default; Admin may revoke it individually; audited/versioned |
| Geographic Area/POI/Transit master | BO | Admin/Manager | Core identity; source and verification audited |
| Nearby Place Relation | System + BO review | Worker; Manager reviews/recalculates | Project relation inherited unless override |
| Discovery Collection | BO + System | Admin/Manager | Rule validation, preview and publication gate |
| Core Property Fields/workflows | Code | Developer | Not configurable from UI |
| CSV Template structure | Code + version | Developer/System | Manager uses template, cannot redefine it |
| Hot Property | BO | Manager/Admin | Rule-enforced |
| Audit Event | System | Read only by capability | Cannot edit/delete in normal UI |
| Search projection/cache | System | Worker | Rebuilt/revalidated from authoritative data |

## Prototype Overlay Display

The prototype should use a non-production overlay legend:

- Gold outline: Back Office editable
- Blue outline: System-generated
- Gray outline: Code-owned
- Red dotted outline: Pending business/legal/provider input

Selecting a highlighted region opens a small panel with owner, role, source, localization, publish workflow and validation notes.
