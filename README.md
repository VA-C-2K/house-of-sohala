# House of Sohala

A wedding wear directory: clothes and jewellery rental shops, feta artists and makeup artists, in one place.

## Layout

| Path              | What it is                                          |
| ----------------- | --------------------------------------------------- |
| `apps/web`        | Public website (React Router on Cloudflare Workers) |
| `apps/api`        | Backend API (Hono on Cloudflare Workers)            |
| `packages/shared` | Constants, validation and types used by web and API |
| `packages/db`     | Sequelize models (tables are created by hand)       |

## Run locally

Needs Node 22 and pnpm 10.28 (run `corepack enable` once).

```
pnpm install
cp apps/web/.dev.vars.example apps/web/.dev.vars
pnpm --filter web dev
```

Open http://localhost:5173.

## Run the API

Start the local database with `docker compose -f infra/docker-compose.yml up -d` and create the tables. The API reads it through the `localConnectionString` in `apps/api/wrangler.json`.

```
pnpm --filter api dev
```

Open http://localhost:8787/vendors.

## Scripts

| Command                        | What it does                                         |
| ------------------------------ | ---------------------------------------------------- |
| `pnpm --filter web dev`        | Local dev server for the website                     |
| `pnpm check`                   | Types, lint, build and a dry-run deploy (same as CI) |
| `pnpm format`                  | Fix formatting and import order                      |
| `pnpm --filter web run deploy` | Build and deploy the website to Cloudflare           |
| `pnpm --filter api run deploy` | Deploy the API to Cloudflare                         |

## Languages

English at `/`, Marathi at `/mr`, Hindi at `/hi`. Text lives in `apps/web/src/i18n.ts`.

## Secrets

Secrets go to Cloudflare with `pnpm --filter web exec wrangler secret put NAME`, never into the repo.
