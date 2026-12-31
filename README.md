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

Open http://localhost:5173. To see the app with sample shops and outfits, without the API, run this instead:

```
pnpm --filter web demo
```

In the demo, open Account, press "Continue with Google" and pick a sample account. Bookings and holds are kept until you stop the command. The cart, date and sizes are kept in the browser.

| To see it as     | Open                                           | Pick                                                   |
| ---------------- | ---------------------------------------------- | ------------------------------------------------------ |
| Customer         | `/account`, "Continue with Google"             | A customer                                             |
| Lender or artist | `/sign-in`, "Continue with Google"             | A shop or artist                                       |
| New lender       | `/list-your-shop`, "Continue with Google"      | Rajesh Shinde. He waits until the admin approves him.  |
| Admin            | `/admin`, "Continue with Google"               | Admin                                                  |
| Family voting    | Look Builder, "Share for votes", copy the link | No sign-in. Open the link in a private window to vote. |

The store list will come from the API. Until that route exists, Stores shows "Try again" outside the demo.

## Run the API

Start the local database with `docker compose -f infra/docker-compose.yml up -d` and create the tables. The API reads it through the `localConnectionString` in `apps/api/wrangler.json`.

```
cp apps/api/.dev.vars.example apps/api/.dev.vars
pnpm --filter api dev
```

Put your Supabase project URL in `apps/api/.dev.vars`. On Cloudflare, set it once with `pnpm --filter api exec wrangler secret put SUPABASE_URL`.

Photos go to R2. Local runs keep them on your computer. Before the first deploy, create the bucket once with `pnpm --filter api exec wrangler r2 bucket create house-of-sohala-photos`.

Open http://localhost:8787/health.

## Scripts

| Command                        | What it does                                         |
| ------------------------------ | ---------------------------------------------------- |
| `pnpm --filter web dev`        | Local dev server for the website                     |
| `pnpm --filter web demo`       | Local website with sample shops and outfits          |
| `pnpm check`                   | Types, lint, build and a dry-run deploy (same as CI) |
| `pnpm format`                  | Fix formatting and import order                      |
| `pnpm --filter web run deploy` | Build and deploy the website to Cloudflare           |
| `pnpm --filter api run deploy` | Deploy the API to Cloudflare                         |

## Photos and icons

| Folder                | What it holds                                                        |
| --------------------- | -------------------------------------------------------------------- |
| `apps/web/src/assets` | Logo, icons, home and occasion photos. These stay in the app.        |
| `apps/web/src/demo`   | Sample shops, outfits and their photos. Delete once real ones exist. |

## Folders

`components` and `routes` in `apps/web/src` have one folder each for `customer`, `lender`, `admin` and `common`. `components/ui` holds the base parts from shadcn (button, badge, sheet, popover, switch, toasts), set up in `apps/web/components.json` and styled with our own colours. `lib` holds shared helpers and texts, `store` holds data and rules.

## Data

All data calls are in `apps/web/src/lib/api.server.ts`. The browser reads and changes customer data only through `/data`, which calls that file. TanStack Query does this in `apps/web/src/store/account-query.ts`: it refreshes when the page gets focus and when the connection is back, every 10 seconds on the outfit page and cart, and every 60 seconds on lender and admin pages. React Context in `store/store.tsx` gives the data to the screens. Small changes show at once: `store/optimistic.ts` says what each one looks like before the server answers, and a refused change goes back by itself. The sample version is in `apps/web/src/demo/server.ts`. To use the real API, change the calls in `api.server.ts`; the screens stay the same.

Pages marked with `demoPage` (cart, Look Builder, voting, Ask Reet, My bookings, and all lender and admin pages) answer "not found" outside the demo until the API has them.

Demo data is used only by `pnpm --filter web demo`. It never goes into the live build.

## Languages

English at `/`, Marathi at `/mr`, Hindi at `/hi`. Page text lives in `apps/web/src/lib/i18n.ts`. Shorter texts are written in English in the screen as `say("...")`, with Marathi and Hindi in `apps/web/src/lib/phrases.ts`.

## Design

Colours, fonts, text sizes and movement live in `apps/web/src/styles/app.css`. Only the colours and sizes listed there work as class names.

| Use                       | Class names                                                  |
| ------------------------- | ------------------------------------------------------------ |
| Background, raised layers | `page`, `surface`, `menu`                                    |
| Main and secondary text   | `text`, `muted`                                              |
| Divider, field border     | `line`, `edge` (3:1 contrast)                                |
| Brand, text on brand      | `button`, `header`, `on-brand`                               |
| Active item, focus ring   | `gold`, `focus`                                              |
| Success, warning, error   | `good`, `warn`, `bad`, each with a `-text` colour            |
| Corners                   | `sm` photo, `lg` cover, `xl` control, `2xl` popup, `3xl` bar |

Spacing is in 4 px steps: 1, 2, 4 and 6 (4, 8, 16, 24 px). It stays the same when the phone uses large text, so give buttons and rows a minimum height, never a fixed one.

Use `start` and `end`, not `left` and `right`. Show photos with the `Photo` component; it handles missing files.

## Secrets

Secrets go to Cloudflare with `pnpm --filter web exec wrangler secret put NAME`, never into the repo.
