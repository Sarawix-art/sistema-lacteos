# AGENTS.md

NestJS 12 + TypeORM/PostgreSQL backend for a dairy management system. ESM (`"type": "module"`), no `opencode.json`, no CI, no Docker.

## Commands

Run from this directory (the repo root).

- `npm run start:dev` — watch mode; needs `.env` and a reachable Postgres.
- `npm run build` — `nest build`; this is also the only typecheck (there is no `typecheck` script). `start:prod` runs `node dist/main`.
- `npm run lint` — oxlint (type-aware) over `src/` and `test/`; there is no ESLint.
- `npm run format` — Prettier (`src/**/*.ts`, `test/**/*.ts`); style is single quotes + trailing commas.
- `npm test` — Vitest, all `**/*.spec.ts`. Single file: `npx vitest run src/app.controller.spec.ts`.
- `npm run test:e2e` — Vitest with `vitest.config.e2e.ts`, all `**/*.e2e-spec.ts`.

Test baseline: `npm run test:e2e` passes (it boots the real `AppModule`, so it needs the live DB). `npm test` currently fails 24 of 25 specs because the scaffolded feature specs do not mock `Repository`/`DataSource`/`JwtService`; don't assume your change broke them.

Password recovery has its own specs: `src/usuarios/password-recovery.service.spec.ts` (unit, mocked) and `test/password-reset.e2e-spec.ts` (e2e; it inserts and deletes its own `usuario`/`cliente` rows in the real DB).

Feature work follows SDD: specs live in `specs/<NNN>-<feature>/` (`spec.md`, `plan.md`, `tasks.md`). Read the spec of a feature before changing it, and tick the tasks as you go.

## Environment

`.env` at the repo root is required and gitignored. Keys read by code:

- `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE` — read with `getOrThrow`; the app aborts at startup if any is missing.
- `JWT_SECRET` — `UsuariosModule` throws if unset.
- `PORT` — optional, defaults to 3000.
- `BOOTSTRAP_ADMIN_SECRET` exists in `.env` but is not referenced anywhere in `src/`.
- `PASSWORD_RESET_URL` / `PASSWORD_RESET_TTL_MINUTES` — password recovery link base and token TTL (default 15).
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — mail. See `.env.example`.

## Import / module rules

- Because of `module: nodenext` + ESM, every relative import must end in `.js`, even in TypeScript: `import { AppModule } from './app.module.js'`. Forget it and build/runtime fails.
- `src/main.ts` uses top-level `await`, no global prefix and no global `ValidationPipe`.
- Swagger UI is served at `/api/docs` (JSON at `/api/docs-json`) via `@nestjs/swagger`; every controller has `@ApiTags`, and `usuarios` also has `@ApiBearerAuth()` on protected routes.
- Each domain folder (`src/productos`, `src/usuarios`, …) has `*.controller.ts`, `*.service.ts`, `*.module.ts`, `entities/`, and specs; register new modules in `src/app.module.ts`.
- Modules that use auth import `UsuariosModule` (it exports `JwtModule`, `JwtAuthGuard`, `RolesGuard`) and also list the guards in `providers`.
- `src/mail` holds `MailModule`/`MailService` (Nodemailer). With no `SMTP_HOST` and `NODE_ENV !== production` it creates an Ethereal account on the first send and logs the reset link plus the Ethereal preview URL; in production a missing `SMTP_HOST` throws.

## Data / domain conventions

- The Postgres schema is managed **outside this repo**: `synchronize: false` and there are no migrations or `.sql` files. TypeORM will not create or alter tables; apply schema changes to the DB manually and keep entities in sync.
- Entities map singular lowercase table names (`@Entity('pedido')`) with explicit `id_<entity>` primary keys and snake_case columns; API JSON uses the same snake_case field names.
- Some queries use raw SQL against tables that have no entity (`administrador`; role lookup in `UsuariosService.iniciarSesion`). Don't remove raw SQL expecting an entity to exist.
- Roles in JWTs are `ADMINISTRADOR` or `CLIENTE`, derived from membership in `administrador` / `cliente`. `@Roles()` must use exactly those strings; `src/usuarios/guards/roles.guard.spec.ts` fails if any other value (e.g. the old `ADMIN`) is used.
- Auth is hand-rolled (no Passport): `JwtAuthGuard` verifies `Authorization: Bearer …` and sets `request.user`; `RolesGuard` reads `@Roles()` metadata. `UsuariosService.crearAdministradorInicial` is not wired to any controller — there is no bootstrap-admin HTTP route.
- Most request bodies are still inline TS types validated manually in controllers/services with explicit checks and `BadRequestException`. Only the `usuarios` auth endpoints use DTOs (`src/usuarios/dto/`) with a **local** `ValidationPipe`; do not register a global pipe with `whitelist`, it would strip the inline bodies of the other 12 modules.
- Password recovery lives in `src/usuarios/password-recovery.service.ts` and the existing `recuperacion_password` table (`token_hash` unique, `usado`, `fecha_expiracion`): the raw token is never stored (only SHA-256), it expires after `PASSWORD_RESET_TTL_MINUTES`, is single-use, and requests are limited to 1/minute and 3/hour per user. `POST /usuarios/recuperar-password` always answers 200 to avoid account enumeration.
- Multi-entity flows use `dataSource.transaction(manager => …)` with `manager.findOne(Entity, { lock: { mode: 'pessimistic_write' } })` and direct entity imports instead of cross-feature module imports. Status transitions are guarded (e.g. pedido `PENDIENTE → CONFIRMADO`, pago `PENDIENTE → PAGADO/RECHAZADO`, factura `EMITIDA → ANULADA`); preserve these checks.
- `numeric` columns are typed `number` in entities but pg returns strings: normalize with `Number(...)` and round with `toFixed(2)`. Order totals are accumulated in integer cents before being stored.
- Deletion is soft: `activo: false` via `PATCH :id/desactivar`; list queries filter `activo: true`. Don't add hard deletes.
- Error messages, comments, and response payloads are Spanish (usually `{ mensaje, ... }`); match the existing language and shape.
