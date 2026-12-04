# 46 Real Estate

NestJS, Next.js and shared packages for 46 Real Estate. Start with [AGENTS.md](./AGENTS.md) for engineering rules and [PROGRESS.md](./PROGRESS.md) for verification evidence. The HTML prototype remains in [prototype/](./prototype/README.md).

## Local development

Requirements are Node.js `24.21.0`, pnpm `12.25.1` and native PostgreSQL 18 for readiness testing. Node and pnpm pins live in [`.node-version`](./.node-version) and [`package.json`](./package.json).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:3000/th` or `http://localhost:3000/en`. The connection indicator checks Nest liveness. The check button uses a same-origin Next BFF endpoint. In local development, Swagger UI is at `http://127.0.0.1:4000/docs`.

In VS Code, open the repository root and use the workspace TypeScript version from [workspace settings](./.vscode/settings.json). If Nest imports still show old diagnostics after reinstalling dependencies, run **TypeScript: Restart TS Server** from the Command Palette.

For database readiness, connect to local PostgreSQL in `psql` as an administrator and create a dedicated login and empty development database:

```sql
CREATE ROLE realestate_dev LOGIN;
\password realestate_dev
CREATE DATABASE "46_realestate" OWNER realestate_dev;
```

Copy `apps/api/.env.example` to `apps/api/.env`, uncomment `DATABASE_URL` and fill in your local PostgreSQL credentials. URL-encode special characters in credentials. Run `pnpm --filter @46/api exec prisma migrate deploy` before using the database. The Nest start script loads the local file and ConfigModule validates the settings. Check `http://127.0.0.1:4000/health/ready` for a 200 response. Without a configured or reachable database it returns 503, while `/health/live` still checks the API process. When editing Nest TypeScript, run `pnpm --filter @46/api build` to recompile. The running local process watches the resulting JavaScript.

The native integration runner creates a fresh temporary PostgreSQL cluster and a separate `realestate_test` database on a free loopback port. Each run resets the fixture by recreating the cluster. On Windows PowerShell:

```powershell
$env:PG_BIN = 'C:/Program Files/PostgreSQL/18/bin'
pnpm test:db
```

On other systems, set `PG_BIN` to the PostgreSQL 18 binary directory. The runner applies migrations twice, checks schema drift and runs database integration tests. You can also run `pnpm test` with `TEST_DATABASE_URL` pointing to a dedicated test database that already has the migrations applied. The ordinary test command skips PostgreSQL cases when that variable is absent.

## Back Office sign-in

Open `http://localhost:3000/th/back-office/sign-in`. Interactive login requires an active Internal User in the migrated development database. The smoke runner below creates its own user and database for the duration of the test.

Copy `apps/web/.env.example` to `apps/web/.env.local` when changing `NEST_API_URL` from its loopback default. For a non-loopback web host, set `WEB_ORIGIN` to the exact HTTPS origin without a trailing slash.

To test the built Next app, Nest API and PostgreSQL together on Windows PowerShell:

```powershell
pnpm --filter @46/web exec next build --webpack
$env:PG_BIN = 'C:/Program Files/PostgreSQL/18/bin'
$env:TEST_BACK_OFFICE_SMOKE = '1'
pnpm test:db
```

The smoke test uses loopback ports 3300 and 4400 and covers localized sign-in, login, cookie protections, session rotation and logout.

## Verification

```sh
pnpm lint
pnpm secrets:check
pnpm format:check
pnpm typecheck
pnpm contract:check
pnpm test
pnpm build
pnpm test:smoke
```

When changing the Nest HTTP contract, run `pnpm contract:generate` and commit both the OpenAPI JSON and generated client. To apply the Identity and Audit migration locally, set `DATABASE_URL` for the dedicated development database, then run `pnpm --filter @46/api exec prisma migrate deploy`. Application startup uses the existing database and does not apply migrations.
