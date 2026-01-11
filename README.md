# Layar – Cloudflare-native Digital Signage MVP

This monorepo contains a minimal, production-oriented starter for a digital signage SaaS that runs entirely on Cloudflare’s free tier. It ships a creator dashboard (Next.js on Cloudflare Pages), an edge API (Workers + D1 + R2 + Durable Objects), a lightweight browser player with offline caching, and shared types/schemas.

## Project layout

- `apps/dashboard` – Next.js 14 dashboard for managing media, playlists, schedules, and devices. Designed for Cloudflare Pages.
- `apps/player` – Static PWA player that runs inside any modern browser / smart display. Caches playlists and media for offline playback.
- `workers/backend` – Cloudflare Worker API that handles auth, playlists, device sync, uploads (proxied to R2), and realtime notifications.
- `packages/shared` – Reusable TypeScript contracts shared across the stack.
- `infrastructure/d1` – SQL schema for D1 (users, media, playlists, schedules, device events).

## Prerequisites

- Node.js ≥ 18 and npm (or pnpm).
- `wrangler` CLI (`npm i -g wrangler`) or via workspace devDependencies.
- A Cloudflare account with D1, R2, Workers, Pages, and Queues enabled (all available on free tier during beta).

## Getting started

```bash
# install dependencies (workspace-aware)
npm install

# run dashboard locally (Next.js)
npm run dev:dashboard

# run player locally (static via wrangler pages)
npm run dev:player

# run worker locally (miniflare)
npm run dev:worker
```

> **Note**: `wrangler dev` and `wrangler pages dev` both respect the bindings in `workers/backend/wrangler.toml`. Adjust the IDs to match your Cloudflare account before deploying.

## Environment & bindings

Update `workers/backend/wrangler.toml` with real resource identifiers:

| Binding | Purpose | Notes |
|---------|---------|-------|
| `DB` | Cloudflare D1 database | Import `infrastructure/d1/schema.sql` via `wrangler d1 execute` |
| `MEDIA_BUCKET` | Cloudflare R2 bucket | Grant public read via custom domain / CDN |
| `deviceCoordinator` | Durable Object namespace | Handles lightweight per-account notifications |
| `PUBSUB` | Cloudflare Queue (Pub/Sub) | Broadcast playlist updates & heartbeats |
| `JWT_SECRET` | HMAC secret for dashboard sessions | Change in production |
| `ADMIN_SEED_TOKEN` | Single-use bootstrap token | Required to create the first admin user |
| `PUBLIC_BASE_URL` | Worker base URL | Used for generating direct upload URLs |

Dashboard (`apps/dashboard`) expects `NEXT_PUBLIC_API_BASE_URL` at build time, pointing to the Worker (e.g. `https://api.yourdomain.com`).

Player (`apps/player`) is configured at runtime via the setup screen – no build-time envs needed. Provide the Worker API base URL and the public R2 (or CDN) origin that serves media.

## Database migration

```bash
# create database (once)
wrangler d1 create layar

# apply schema
wrangler d1 execute layar --file ./infrastructure/d1/schema.sql
```

## Bootstrap admin user

1. Deploy the worker (or run locally).
2. Call `POST /auth/bootstrap` with header `Authorization: Bearer <ADMIN_SEED_TOKEN>` and JSON body `{ "email": "you@example.com", "password": "strong-password" }`.
3. Use the resulting credentials to log into the dashboard (`/login`).

## Media uploads flow

1. Dashboard requests a signed upload via `POST /uploads/sign`.
2. Worker reserves a record in D1 and returns a direct Worker endpoint (`PUT /uploads/:assetId`).
3. Dashboard uploads the binary; Worker streams it into R2.
4. Dashboard confirms completion via `POST /uploads/:assetId/complete`.

Adjust `MEDIA_BUCKET` to expose files via a public R2 custom domain or Cloudflare Images/Stream if you need heavy video workloads.

## Player behaviour

- On first launch the PWA asks for API base, media base, device ID, and token. These values are stored in `localStorage`.
- Fetches `/devices/:deviceId/playlist` (with `x-device-token`) every 30 seconds.
- Caches playlist JSON + media assets in Cache Storage for offline playback.
- Sends heartbeats every minute via `/devices/heartbeat`.
- Registers a service worker (`apps/player/public/sw.js`) that:
  - pre-caches static shell files,
  - caches playlist JSON (`network-first`), and
  - caches media assets (`cache-first`).

## Realtime updates

- Worker pushes `PLAYLIST_UPDATED` events to Cloudflare Queues (`PUBSUB`) and Durable Object (`deviceCoordinator`).
- Extend the Durable Object to fan out WebSockets/SSE once the player adopts push updates.

## Deploying to Cloudflare

1. **Worker** – `cd workers/backend && npm run deploy` after adjusting bindings.
2. **Dashboard** – Connect `apps/dashboard` to Cloudflare Pages and set `NEXT_PUBLIC_API_BASE_URL` in Pages project settings. Build command: `npm install && npm run build`. Output: `.next`.
3. **Player** – Publish `apps/player/public` as a separate Pages project (`npm run build` and upload `dist/`). No build step required if you upload static assets directly.

## TODO / next steps

- Add automated tests (Vitest) for Worker routes & D1 access patterns.
- Integrate Cloudflare Access or JWT-based middleware for dashboard ↔ Worker auth.
- Add playlist editing UI (drag/drop reordering, duration controls) and scheduling screens.
- Replace DIY uploads with R2 multipart signatures or Cloudflare Stream for long-form video.
- Implement Web Push / Durable Object subscriptions for instant player refresh.
