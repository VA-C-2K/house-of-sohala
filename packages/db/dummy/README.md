# Dummy data

| File          | What it does                                                 |
| ------------- | ------------------------------------------------------------ |
| `add.sql`     | Adds dummy shops, customers and bookings. Safe to run twice. |
| `remove.sql`  | Removes them and everything attached to them.                |
| `photos.mjs`  | Uploads or removes the dummy photos in R2.                   |
| `tables.sql`  | Creates the tables. Only for a local, empty database.        |
| `sign-in.mjs` | Fake Google sign-in. Only for local runs.                    |

## On the live database

1. In the Supabase SQL editor paste `add.sql`, put your email and phone at the top, and run it. Do not save them into the repo.
2. From the repo root: `node packages/db/dummy/photos.mjs upload`

To remove: select the first statement of `remove.sql` and run it to see the counts, then run the whole file, then `node packages/db/dummy/photos.mjs remove`.

Run `add.sql` again when holds and waiting enquiries have expired.

## Run everything on your computer

Nothing here touches the live database. Commands are for PowerShell, from the repo root, with Docker running. Stop anything else that uses port 5432.

1. Put these in the two local files. Keep a copy of what was there.
   - `apps/api/.dev.vars`: `SUPABASE_URL=http://127.0.0.1:9999`
   - `apps/web/.dev.vars`: `SUPABASE_URL=http://127.0.0.1:9999` and `SUPABASE_ANON_KEY=local`

2. Start a fresh database, create the tables and add the data. This deletes the local database first.

   ```
   docker compose -f infra/docker-compose.yml down -v
   docker compose -f infra/docker-compose.yml up -d
   docker compose -f infra/docker-compose.yml exec db sh -c "until pg_isready -h localhost -U postgres; do sleep 1; done"
   (Get-Content packages/db/dummy/add.sql -Raw).Replace("('you@example.com') as","('owner@example.com') as").Replace("'0000000000' as","'9999999999' as") | Set-Content -Encoding ascii $env:TEMP\add.sql
   docker compose -f infra/docker-compose.yml cp packages/db/dummy/tables.sql db:/tmp/tables.sql
   docker compose -f infra/docker-compose.yml cp $env:TEMP\add.sql db:/tmp/add.sql
   docker compose -f infra/docker-compose.yml exec db psql -U postgres -d house_of_sohala -v ON_ERROR_STOP=1 -q -f /tmp/tables.sql -f /tmp/add.sql
   node packages/db/dummy/photos.mjs upload --local
   ```

3. Start each in its own terminal:

   ```
   node packages/db/dummy/sign-in.mjs
   pnpm --filter api dev
   pnpm --filter web dev
   ```

4. Open http://localhost:5173 and press "Continue with Google". Pick the owner, the customer or the admin.

For the admin, sign in once as admin, then run:

```
docker compose -f infra/docker-compose.yml exec db psql -U postgres -d house_of_sohala -c "update users set is_admin = true where email = 'admin@example.com'"
```
