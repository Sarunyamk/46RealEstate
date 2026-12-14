# Model independently brokered assets as Properties

Under `CATALOG-Q01: A`, a Property represents an independently brokered asset, including a single condominium room. A Unit represents a separately transactable subdivision of a larger Property that the company manages, such as a room in a whole apartment building. Project and Building describe context; adding a room does not require creating a brokered building Property first.

## Considered Options

Requiring every condominium room to be a Unit beneath a building Property was rejected because the company may only represent that room and has no mandate to manage the building as a whole. The selected boundary simplifies single-asset intake while preserving subdivisions for whole-building work.

## Consequences

Property and Unit are management boundaries, not synonyms for physical building and room. A Listing may reference a standalone Property or a Unit belonging to its Property. Introducing a shared Building later must not silently convert or merge existing Properties into Units; reconciliation requires an explicit reviewed workflow. See the root glossary for terminology and the logical data model for current scope.
