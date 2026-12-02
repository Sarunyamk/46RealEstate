# Version the Project Guide with the product

Keep the **Project Guide** as a separately deployable application in the same repository, while Git branches represent release or work states rather than audiences. This prevents operating instructions from drifting on a long-lived `guide` branch, while allowing `main` to remain the production release line and `demo` to present the **Demo Prototype** independently.

## Consequences

Production, Demo and Guide can use separate deployment targets and access controls without duplicating their source history. The Guide must be reviewed whenever a user-facing Back Office workflow, required business input or launch dependency changes.
