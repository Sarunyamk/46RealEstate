# Next.js Standards

## Responsibilities

Next.js owns public/admin presentation, localized routing, rendering, metadata, interaction, thin BFF routes and cache delivery. It never imports Prisma, queries PostgreSQL or becomes a second business-service layer.

## App Router Rules

- Use App Router and Server Components by default.
- Add Client Components only for state, event handlers or browser APIs.
- Keep `use client` boundaries narrow; do not make a whole page client-rendered for one interactive control.
- Server Components call NestJS directly using the generated server-only API client.
- Client Components call same-origin Route Handlers/BFF, not NestJS directly.
- Route Handlers are public endpoints and require the same authentication/authorization care as any endpoint.

Next.js documentation explicitly warns that a Server Component calling its own Route Handler adds an HTTP round trip; follow the direct-source pattern: https://nextjs.org/docs/app/guides/backend-for-frontend

## Route Structure

```text
app/
  [locale]/
    (marketing)/
    (discovery)/
    (content)/
  admin/
  api/                 thin BFF only
```

- Locale is explicit (`th`, `en`) and validated.
- Language switch maps to the same entity/context, not always Home.
- Admin routes are excluded from public navigation/indexing and use private cache policy.

## Rendering Matrix

| Page | Rendering/cache intent |
| --- | --- |
| Home | Server-rendered; cached with targeted revalidation |
| About/Services/Portfolio | Cached server output; on-demand revalidation |
| Article/Area Guide | Cached server output; on-demand revalidation |
| SEO Landing Page | Server-rendered/indexable; controlled revalidation |
| Search result | Server-rendered from URL state; arbitrary filters noindex |
| Listing detail | Server-rendered; cached by listing/property/media tags |
| Closed listing | Server-rendered, noindex/follow, alternatives |
| Back Office | Dynamic, authenticated, no-store |

Do not use one global rendering strategy for every route.

## Data Access

- Generated OpenAPI client is the only general NestJS HTTP client.
- Wrap calls in domain-named server data functions, not generic fetch helpers.
- Map API DTOs to view models where presentation differs.
- Avoid waterfalls: parallelize independent fetches and stream meaningful sections.
- Do not cache private/authenticated responses in shared caches.

## Metadata and SEO

- Use Metadata API/`generateMetadata` in Server Components.
- Generate canonical, hreflang, robots, sitemap and social images from approved models.
- No free-form structured-data code from CMS.
- Validate localized slug redirects and self-referential canonical.
- Ensure metadata exists in initial HTML.

Official metadata reference: https://nextjs.org/docs/app/getting-started/metadata-and-og-images

## Images and Media

- Public image origins are limited to managed CDN patterns.
- Never allow arbitrary Google Drive URLs in public image optimization.
- Persist width/height/aspect ratio to prevent layout shift.
- Use responsive sizes/formats, meaningful alt text and lazy loading below the fold.
- Hero/LCP image must be intentional; do not preload every image.
- Lazy-load YouTube iframe after a custom poster interaction.

## Interaction and State

- Search/filter state is URL-owned.
- Favorite/Compare state is browser-local and versioned defensively.
- Use progressive enhancement for forms/navigation where practical.
- Loading, empty, error, unauthorized and stale-data states are explicit.
- Mutations show server-confirmed state; optimistic UI is allowed only with rollback/error design.

## Design System

- `packages/ui` contains presentation primitives, tokens and accessible interaction patterns.
- Business components remain in the consuming app/feature.
- Navy + muted gold direction; exact tokens await approved brand inputs.
- Motion must support `prefers-reduced-motion`, keyboard navigation and Core Web Vitals.
- Do not use scroll hijacking, autoplay video, custom cursor obstruction or motion that hides content.

## BFF

- Prefer purpose-built Route Handlers over a catch-all proxy.
- BFF may adapt cookies, CSRF, web-specific payload and safe response shaping.
- BFF never reimplements NestJS publication, pricing or permission rules.
- Forward correlation context safely; do not reflect arbitrary incoming headers.

## TypeScript and Code Quality

- `strict` and the repository's agreed strictness flags are enabled.
- No `any` at boundaries; parse `unknown`.
- No library/database types in components.
- Avoid generic `utils`; locate behavior next to its owner.
- Shared abstraction requires stable semantics and at least two real consumers.

TypeScript strict reference: https://www.typescriptlang.org/tsconfig/strict.html
