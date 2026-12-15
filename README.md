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

On other systems, set `PG_BIN` to the PostgreSQL 18 binary directory. The runner applies migrations twice, checks schema drift and runs database integration tests. You can also run `pnpm test` with `TEST_DATABASE_URL` pointing to a dedicated test database that already has the migrations applied. The ordinary test command skips PostgreSQL cases when that variable is absent. API files run sequentially under the [shared-database test isolation rule](./docs/engineering/testing-strategy.md#repository-integration-tests); explicit concurrency scenarios within a test remain enabled.

## Back Office sign-in

### Fixed review preview

Run from the repository root after building Nest and Next:

```sh
pnpm --filter @46/api build
pnpm --filter @46/web exec next build --webpack
pnpm preview
```

The review preview always uses Web `http://127.0.0.1:56532` and Nest `http://127.0.0.1:56531`. Open `http://127.0.0.1:56532/th/back-office/property-types`. It loads the development database settings from `apps/api/.env`; it does not create or seed a temporary database. Keep the terminal running; Ctrl+C stops both apps. If a port is occupied, stop the previous preview and retry. Do not select a different review port. After code changes, stop the preview, rebuild, then restart it at the same address. Automated tests use separate ports/databases.

### Prisma Studio (fixed port)

From the repository root, run `pnpm db:studio` and open `http://localhost:51212`. Keep that terminal running. The command runs in `apps/api`, where `prisma.config.ts` loads `apps/api/.env` for the development database connection. Studio's web port `51212` is separate from PostgreSQL's database port `5432`. Keep the Studio URL unchanged between review sessions; stop the previous Studio process before starting another instance. This command does not migrate or seed the database.

### Development sign-in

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
