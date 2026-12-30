<!-- Backend 10: replaces azure-database.md. -->
# Supabase

Supabase holds the database, photos and receipts. Login is our own code, so Supabase Auth and the Data API stay **off**.

| Project | Used by | Data |
| --- | --- | --- |
| `ce-club-dev` | Everyone's computer and Vercel previews | Sample data |
| `ce-club-prod` | The live site only | Real people |

Both are in West US (Oregon), under the club's Supabase organization. The free plan allows two active projects, so there's no room for a third.

## Connect to a project

In Supabase, open the project → **Connect**. The site uses two links:

| Name | Which link | Port | Must end in |
| --- | --- | --- | --- |
| `DATABASE_URL` | Transaction pooler | 6543 | `?pgbouncer=true` (and **no** `sslmode`) |
| `DIRECT_URL` | Session pooler | 5432 | `?sslmode=require` |

The site uses the first. Prisma commands such as `migrate` use the second.

- Replace `[YOUR-DATABASE-PASSWORD]`, brackets too. Special characters need URL encoding, for example `@` becomes `%40`.
- **Don't press "Reset database password"** to find the password. It breaks every place that uses the old one.
- Never put the production links in your normal `.env`.

## Change the tables

1. Work on your own local database ([README](../../README.md), Option B), never the shared one.
2. Edit `prisma/schema.prisma`, then run `npx prisma migrate dev --name short-description`.
3. Commit the new folder in `prisma/migrations/` with your code.
4. The project lead runs `npx prisma migrate deploy` on `ce-club-dev`. Production gets it by itself on the next deploy.

## Make a new project

Only needed if one is lost, or the club starts over.

1. **New project** in the club's organization, region **West US (Oregon)**. Save the database password in the club's password manager.
2. Turn the **Data API** off.
3. Create the private `club-files` bucket: [File storage](file-storage.md).
4. For production, put the values in [Vercel](vercel.md) and deploy. That creates the tables.
5. Create the first officer: [First officer and backups](backups.md).

## Good to know

- **Free projects pause** after about a week with little activity. Restore it from the dashboard. The live site doesn't work while it's paused.
- **The free plan has no backups.** We make our own every week: [First officer and backups](backups.md).
- Supabase's certificate in `src/lib/database-ssl.js` expires on **April 26, 2031**. The comment in that file says how to replace it.
