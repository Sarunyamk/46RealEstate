# Property Discovery Benchmark

> Research date: 2026-12-02 · Purpose: inform 46 Real Estate discovery and data requirements; not copy competitor UI.

## Observed Patterns

| Product | Useful pattern | Implication for 46 Real Estate |
|---|---|---|
| [DDproperty](https://www.ddproperty.com/%E0%B8%A3%E0%B8%A7%E0%B8%A1%E0%B8%9B%E0%B8%A3%E0%B8%B0%E0%B8%81%E0%B8%B2%E0%B8%A8%E0%B9%83%E0%B8%AB%E0%B9%89%E0%B9%80%E0%B8%8A%E0%B9%88%E0%B8%B2) | Price/bed/bath/furnishing, school/luxury/low-rise themes and station-specific popular links | Support core filters plus curated, indexable POI/theme landing pages |
| [PropertyHub](https://propertyhub.in.th/en) | One search surface accepts zone, project, BTS, province and school; home exposes popular stations/universities | Use typed location autocomplete and Discovery Collections |
| [LivingInsider](https://www.livinginsider.com/en/transit/all-station-bts-condo-rent) | Dedicated transit/academy/pet pages; cards display nearest transit/mall distance | Put verified nearby context on cards and detail, not only description text |
| [FazWaz](https://www.fazwaz.com/apartment-for-rent-near-me) | Move-in, pet policy, keyword, floor/storey/year, view, features, furnishing, video and list/map controls | Use progressive “More filters” and type-aware attributes instead of showing every filter at once |
| [Rightmove](https://faq.rightmove.co.uk/support/solutions/articles/7000048777-how-to-start-your-search-on-rightmove) | Radius, added date, must-have, keyword prioritization, map view | Keep keyword/map/recency patterns as phased enhancements where inventory supports them |
| [Realtor.com](https://www.realtor.com/homemade/how-to-personalize-your-home-search-on-realtor-com/) | School/location search, boundary/map layers and commute-time discovery | Model POIs now; defer boundary and commute routing until verified providers/data exist |

## Approved MVP Additions

- Core filters: bedroom, bathroom, usable/land area, furnishing, pet policy, move-in availability and last verified.
- Typed location search: Geographic Area, Project and POI.
- POI categories: Transit Station, School, University, Hospital, Shopping Mall, Park, Business District and Airport.
- Approximate distance on card/detail; routed walking distance only when verified.
- Discovery Collections on Home and curated SEO Landing Pages.
- Backoffice management for POI verification, nearby calculation/review and Manual/Dynamic Collections.

## Deliberately Deferred

- Map/draw-boundary search
- commute-time routing
- public accounts, saved-search alerts and notifications
- external market-price comparison/valuation
- AI keyword/image search
- school catchment claims

## Data Principle

Do not store `nearBts`, repeated station text or manually typed distance on each Listing. Project/Property coordinates and POI identities are authoritative; Nearby Place Relations and public search projections are derived and rebuildable.
