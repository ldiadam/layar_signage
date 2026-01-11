# Repository Guidelines

## Project Structure & Module Organization
- `apps/dashboard` – Next.js dashboard UI; `/app/(dashboard)` holds authenticated routes, `/app/(auth)` handles login.
- `apps/player` – Static PWA player; service worker and offline cache live under `public/`.
- `workers/backend` – Cloudflare Worker API (Routes in `src/routes`, Durable Object in `src/index.ts`).
- `packages/shared` – Shared TypeScript contracts; rebuild with `npm run build --workspace shared` after editing `src/`.
- `infrastructure/d1` – SQL schema for D1 database; apply via `wrangler d1 execute`.

## Build, Test, and Development Commands
- `npm run dev:dashboard` – Start the Next.js dashboard on port 3100.
- `npm run dev:player` – Serve the player via Wrangler Pages dev.
- `npm run dev:worker` – Run the Worker locally with Miniflare using `wrangler dev`.
- `npm run build` – Build all workspaces (dashboard, player, worker, shared).
- `npm run lint` – Lint the monorepo with Biome (exclude `.wrangler/tmp/**` if running locally to avoid generated noise).
- `npm run test --workspace backend-worker` – Execute Worker unit tests with Vitest (add more specs under `workers/backend/tests`).

## Coding Style & Naming Conventions
- TypeScript across the stack; prefer modern ES2022 modules.
- Use Biome (`biome.json` defaults) for formatting and linting; run `npm run lint` before committing.
- Components/pages: PascalCase (`UploadCard.tsx`), hooks: `useCamelCase`, util functions/files: `camelCase`.
- Cloudflare bindings (D1, R2, Durable Objects) are defined in `workers/backend/wrangler.toml`; keep names consistent with code (`env.DB`, `env.MEDIA_BUCKET`).

## Testing Guidelines
- Vitest is configured for the Worker; mirror new routes with unit tests under `workers/backend/tests`.
- Prefer descriptive test names (e.g., `should reject unauthorized playlist creation`).
- Use Miniflare mocks for D1/R2 when adding integration-style tests.

## Commit & Pull Request Guidelines
- Follow conventional-language commit titles (imperative: “Add device health panel”).
- Keep commits focused; separate infra (wrangler bindings) from application logic when possible.
- Pull requests should include: summary of changes, testing evidence (`npm run dev:*`, `npx tsc --noEmit`), and screenshots/GIFs for UI updates.

## Security & Configuration Tips
- Secrets (`JWT_SECRET`, `ADMIN_SEED_TOKEN`) must be set via `wrangler secret put`; never commit plaintext values.
- Update `workers/backend/wrangler.toml` with real resource IDs before deployment; Durable Objects require `new_sqlite_classes` migrations on free tier.
- Devices report health through `/devices/heartbeat`; monitor via dashboard’s Device tab (expects heartbeats every minute).
