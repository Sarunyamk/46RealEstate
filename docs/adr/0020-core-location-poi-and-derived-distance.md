# Keep location and POI relationships in the core domain

Property coordinates, Geographic Areas, Points of Interest and derived Nearby Place Relations are core domain data rather than configurable attributes or free-form Listing text. Discovery, sorting, public claims and SEO depend on consistent geographic identity; storing `nearBts` flags or repeated distance strings would drift. Project-level location is reused by its properties unless an explicit property override is justified, and approximate straight-line distance is the provider-free baseline while routed walking distance remains an optional replaceable calculation.

## Considered Options

- Free-form nearby text was rejected because it cannot support reliable filters, sorting or localized POI pages.
- Dynamic Attribute Definitions were rejected for geographic identity because they cannot enforce station/line relationships or distance semantics.
- A mandatory routing provider was rejected for MVP because it introduces cost and provider dependency; routed distance may be added behind a replaceable distance-calculation port.

## Consequences

Public UI must label approximate distance accurately. POI source, verification and calculation timestamps are retained, exact private coordinates never enter public projections, and only curated POI/filter combinations become indexable SEO pages.
