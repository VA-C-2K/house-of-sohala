# Cloudflare setup

## Account

1. Sign up at cloudflare.com with GitHub, using the personal account (VA-C-2K).
2. Turn on two-factor sign-in.
3. Note the account ID from the dashboard sidebar. It goes into GitHub secrets.

## API token for deploys

1. Go to My Profile, then API Tokens, then Create Token.
2. Use the "Edit Cloudflare Workers" template.
3. Restrict it to your account only.
4. Copy the token once. It is shown only at creation.

## Workers

| Worker  | Source     | Name |
| ------- | ---------- | ---- |
| Website | `apps/web` | www  |

Until a domain is bought, each Worker uses its free `*.workers.dev` address. The website is at https://www.house-of-sohala.workers.dev.

## Rollback

Open the Worker in the dashboard, then Deployments, and pick the previous version. Or run `pnpm --filter web exec wrangler rollback` from the repo root.

## Domain (later)

When the domain is bought, add it under the Worker's Settings, then Domains and Routes. No code change is needed.
