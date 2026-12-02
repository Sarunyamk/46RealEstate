# SEO Requirements

SEO is a primary system requirement affecting content, URLs, rendering, performance and lifecycle—not a post-launch plugin.

## Indexable Page Classes

- Home, About, Services, Portfolio and Contact where appropriate
- approved Content Hub items
- curated SEO Landing Pages
- Published + Available Listing details
- controlled transaction/type/location routes with unique useful content

## Non-indexable Page Classes

- Back Office/auth/preview/draft
- arbitrary query/filter/sort/search combinations
- empty or nonsensical result pages
- Closed/Unpublished/Archived Listings
- Inquiry success and private utility pages

Non-indexable pages may remain accessible to users. Closed Listing uses `noindex, follow`, is removed from sitemap and offers alternatives.

## URL and Localization

- Explicit `/th` and `/en`
- Stable Listing Code plus localized descriptive slug
- One canonical URL per localized Listing/transaction
- Self-referential canonical in the same language
- reciprocal hreflang for approved language pairs; optional x-default policy decided during implementation
- permanent redirect from old localized slugs
- deterministic filter query ordering

## Faceted Navigation

- User filter URLs are shareable but not automatically indexable.
- Curated SEO Landing Pages are explicit CMS entities with unique content/query definition.
- Do not generate pages for every price/bed/amenity combination.
- POI/filter combinations become indexable only through an approved SEO Landing Page or Discovery Collection with unique TH/EN content and sufficient live inventory.
- Do not auto-generate indexable pages for every station, school, radius or empty/low-inventory combination.
- Empty/nonsensical combinations return correct status/robots behavior.

Google warns faceted navigation can create near-infinite crawl spaces: https://developers.google.com/crawling/docs/faceted-navigation

## Rendering and Metadata

- Primary content and metadata server-rendered in initial HTML.
- Per-locale title, description, canonical, hreflang, robots and OG/social image.
- System generates canonical/hreflang/structured data; CMS cannot inject arbitrary head code.
- Admin/draft/preview excluded by authentication and robots metadata.

## Structured Data

Use only data visible and true on the page:

- Organization on Home/About
- BreadcrumbList for navigable hierarchy
- Article/BlogPosting for Content Hub where applicable
- schema.org semantic types for Property/Offer where accurate, without claiming a Google rich result that Google does not document

Google's supported rich-result list does not currently define a general real-estate-listing result; do not misuse Product/VacationRental markup merely to seek rich results. Validate with Schema Markup Validator and applicable Google Rich Results Test.

References:

- Organization: https://developers.google.com/search/docs/appearance/structured-data/organization
- Article: https://developers.google.com/search/docs/appearance/structured-data/article
- Breadcrumb: https://developers.google.com/search/docs/appearance/structured-data/breadcrumb

## Sitemap and Robots

- Generate localized sitemap index/partitions from authoritative publish state.
- Include only canonical indexable URLs and truthful `lastmod`.
- Support image sitemap data for managed crawlable CDN images.
- Remove Closed Listing from sitemap promptly; sitemap removal alone does not deindex, so robots metadata remains required.
- `robots.txt` points to sitemap and blocks obvious non-content paths without being misused as canonicalization.

Google sitemap guidance: https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview

## Content Quality

- Thai/English reviewed content; no thin auto-translation.
- Location/type landing pages require useful introduction, FAQs/context, internal links and sufficient live inventory.
- Station/school/university pages explain the place, distance semantics and relevant area context; they must not imply school catchment, guaranteed walking time or official affiliation without verified evidence.
- Case Studies and claims require evidence/approval.
- Article authorship and modified/published dates are accurate.
- Related links connect Article/Area Guide/Listing without doorway-page generation.

## Images and Media

- Managed CDN URLs crawlable and stable
- descriptive filenames where practical and localized alt text
- dimensions/aspect ratio and responsive variants
- cover/social images deliberately selected
- image sitemap for valuable property media
- no Drive hotlinks

## Performance and Experience

At p75 mobile and desktop field data:

- LCP ≤ 2.5 s
- INP ≤ 200 ms
- CLS ≤ 0.1

Measure real users; Lighthouse is diagnostic, not the sole acceptance source. Animations, map and analytics cannot waive budgets.

Google Core Web Vitals: https://developers.google.com/search/docs/appearance/core-web-vitals

## Monitoring

- Search Console ownership and sitemap submission
- index coverage/canonical/hreflang monitoring
- Core Web Vitals by page class
- structured-data errors
- 404/redirect and closed-listing trends
- organic landing/conversion events without PII
- periodic content/inventory quality review
