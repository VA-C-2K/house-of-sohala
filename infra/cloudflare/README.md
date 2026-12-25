# Cloudflare setup

## Account

1. Sign up at cloudflare.com with GitHub, using the personal account (VA-C-2K).
2. Turn on two-factor sign-in.
3. Note the account ID from the dashboard sidebar. It goes into GitHub secrets.

## API token for deploys

1. Go to My Profile, then API Tokens, then Create Token.
2. Use the "Edit Cloudflare Workers" template.
3. Restrict it to your account only.
4. If the API deploy later fails with an authentication error, edit the token and add Account, Hyperdrive, Edit.
5. Copy the token once. It is shown only at creation.

## Workers

| Worker  | Source     | Name |
| ------- | ---------- | ---- |
| Website | `apps/web` | www  |
| API     | `apps/api` | api  |

Until a domain is bought, each Worker uses its free `*.workers.dev` address. The website is at https://www.house-of-sohala.workers.dev and the API at https://api.house-of-sohala.workers.dev.

## Database (Supabase through Hyperdrive)

1. Create the Supabase project in Mumbai (`ap-south-1`), with the Data API off and automatic RLS on.
2. In Supabase, click Connect and copy the Direct connection string. Hyperdrive does its own pooling. If Hyperdrive cannot save it, use the Session pooler string.
3. In Cloudflare, go to Storage and Databases, then Hyperdrive, then Create, and paste that string. Create two configs:

| Config                      | Binding             | Caching | Used for                         |
| --------------------------- | ------------------- | ------- | -------------------------------- |
| `house-of-sohala-db-cached` | `HYPERDRIVE_CACHED` | On      | Public reads                     |
| `house-of-sohala-db-live`   | `HYPERDRIVE_LIVE`   | Off     | Writes, bookings and fresh reads |

4. Put both Hyperdrive IDs in `apps/api/wrangler.json`. The IDs are not secrets. The connection string is, so it lives only in Hyperdrive.

## Rollback

Open the Worker in the dashboard, then Deployments, and pick the previous version. Or run `pnpm --filter web exec wrangler rollback` (or `--filter api`) from the repo root.

## Domain (later)

When the domain is bought, add it under the Worker's Settings, then Domains and Routes. No code change is needed.
