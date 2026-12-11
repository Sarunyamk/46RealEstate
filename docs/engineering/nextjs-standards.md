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
    back-office/      Thai only
  api/                 thin BFF only
```

- Public routes use and validate an explicit locale (`th`, `en`). The language switch preserves entity and filter context.
- Back Office pages use `/th/back-office` and a Thai-only interface. Existing URLs below `/en/back-office` redirect to their Thai equivalents with the path and query intact.
- Admin routes are excluded from public navigation/indexing and use private cache policy.

## Localization

- `apps/web/src/i18n/locales.ts` owns supported locales, native language names and the default route locale.
- Store static UI copy in `apps/web/src/i18n/messages/<locale>.ts` grouped by the UI area or feature that owns it. Split a group into its own file per language once it becomes large enough to maintain independently.
- Match Public UI keys in Thai and English. Use server-side `getMessages(locale)` and pass relevant copy to Client Components.
- Store Thai-only Back Office interface copy in `apps/web/src/i18n/messages/back-office/th.ts`. An editor can still manage both language versions of public content.
- Localized content edited in Back Office, such as Listing descriptions and articles, comes from the API. Format runtime values such as prices and dates using the active locale.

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
- Define the API/view-model contract and all loading, empty, error, unauthorized and stale states before building a data-driven UI. Mock/demo shape never becomes a second contract.
- Avoid waterfalls: parallelize independent fetches and stream meaningful sections.
- Do not cache private/authenticated responses in shared caches.

## Caching and Revalidation

- Declare cache intent at the owned server data function or route; never rely on remembered framework defaults because Next.js caching behavior changes across versions and with Cache Components.
- Public content may opt into caching with stable entity/collection tags; publication events trigger targeted tag/path revalidation.
- Back Office, session-bound and private reads are dynamic/no-store and never enter a shared cache.
- Do not use site-wide revalidation for one Listing, and do not add `no-store` to every request by habit.
- Decide whether to enable Next.js Cache Components during Phase 0 after a pinned-version spike; until then, do not document APIs from the previous and new cache models as interchangeable.

Official references: https://nextjs.org/docs/app/api-reference/functions/fetch and https://nextjs.org/docs/app/getting-started/caching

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
- Use React Hook Form with `zodResolver` and the shadcn Field/Input components from `packages/ui` for feature forms. Keep the form schema with its feature and link field errors to inputs. Nest validates the HTTP request against its own contract.
- Use React `useTransition` for the pending state of async Back Office form actions and prevent repeated submissions while pending.
- Loading, empty, error, unauthorized and stale-data states are explicit.
- Mutations show server-confirmed state; optimistic UI is allowed only with rollback/error design.
- Do not use an Effect for server data fetching, derived render state or event logic. Use an Effect only to synchronize with an external browser system; add memoization only when measurement or referential stability requires it.

## Route Resilience

- Provide `loading.tsx`, `error.tsx`, `not-found.tsx` and narrower boundaries where the route family has distinct recovery/UX needs; do not generate empty files for every folder.
- `error.tsx`/`global-error.tsx` are Client Components; `global-error.tsx` supplies its own `html` and `body` and is the last-resort boundary.
- Expected form/API failures are typed return states; unexpected exceptions reach an error boundary and safe monitoring path.
- Never show raw stack/provider/database messages. Loading UI uses a layout-matching skeleton where it improves perceived stability and respects reduced motion.

Official error-handling reference: https://nextjs.org/docs/app/getting-started/error-handling

## Design System

- Use the [approved Prototype](../../prototype/README.md) as the visual reference for production pages. Match layout, navigation and visual hierarchy, and use current product requirements to determine visible features and actions.
- Implement each user-facing flow with its UX/UI in the same Next.js work package and review it through a working preview. Follow the [bounded task workflow](./documentation-governance.md#when-finishing-a-bounded-task).
- `packages/ui` contains presentation primitives, tokens and accessible interaction patterns.
- Business components remain in the consuming app/feature.
- Public Web uses the approved editorial luxury direction with navy and muted gold. Exact brand tokens await approved brand inputs.
- Back Office uses a clean, task-focused layout with neutral surfaces, readable typography and clear navigation. Establish a clear hierarchy for actions and use semantic color with text for statuses, errors and destructive actions. Keep tables easy to scan and controls reachable on mobile and by keyboard.
- Use the [Project Guide](../../guide/index.html) as the visual reference for the Back Office shell and surfaces. Use the Users & Roles prototype and current authorization rules for the account management flow.
- Motion must support `prefers-reduced-motion`, keyboard navigation and Core Web Vitals.
- Do not use scroll hijacking, autoplay video, custom cursor obstruction or motion that hides content.

## BFF

- Prefer purpose-built Route Handlers over a catch-all proxy.
- BFF may adapt cookies, CSRF, web-specific payload and safe response shaping.
- BFF never reimplements NestJS publication, pricing or permission rules.
- Forward correlation context safely; do not reflect arbitrary incoming headers.

## Web Security Headers

- Define and test an environment-aware header policy: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, least-privilege `Permissions-Policy` and clickjacking protection through CSP `frame-ancestors` with an appropriate fallback where required.
- Enable HSTS only on an approved HTTPS Production domain/edge; never force it on localhost.
- Disable unnecessary framework-identifying headers, allowlist remote image/media origins and keep CSP `connect-src`, `img-src`, `media-src` and `frame-src` aligned with approved API/CDN/map/YouTube providers.
- Do not copy a static CSP or obsolete `X-XSS-Protection` checklist from a template. Test the final headers at the deployed edge because hosting/CDN may modify them.

## TypeScript and Code Quality

- `strict` and the repository's agreed strictness flags are enabled.
- No `any` at boundaries; parse `unknown`.
- No library/database types in components.
- Avoid generic `utils`; locate behavior next to its owner.
- Shared abstraction requires stable semantics and at least two real consumers.

TypeScript strict reference: https://www.typescriptlang.org/tsconfig/strict.html

## Local Verification

- Run Next build and `next typegen`/typecheck sequentially within one checkout: they write the same `.next` artifacts and can invalidate each other's files when run in parallel.
- Stop the review preview before rebuilding its `.next` directory, then restart it after verification at the fixed ports documented in README.
