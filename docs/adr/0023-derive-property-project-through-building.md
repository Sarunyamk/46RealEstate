# Derive a Property's Project through its Building

Under `REL-Q01/Q02: A`, a Property stores either a Building reference, a direct Project reference, or neither. A Building-linked Property derives its Project from that Building, including a null Project for a standalone Building; storing another Project ID on the same Property was rejected because duplicate membership could drift and affect inherited location and discovery context.

## Consequences

A Building's Project cannot change while any Property references it, including archived Properties. This favors stable existing context over implicit bulk relocation; a future correction workflow needs separate review. PostgreSQL foreign keys and an exclusive-reference check protect the shape. Linking a Property also performs a value-preserving write on the Building row: row locking alone would leave a stale Repeatable Read writer able to miss a newly committed Property. The write creates a serialization conflict without changing Building business fields or timestamps, at the cost of serializing context writes to the same Building. The trigger is a Catalog-owned consistency fence, not a user edit or replacement for Nest authorization, active-reference validation and Audit.
