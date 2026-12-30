# Curiosity Engineering Club Website

The club's website: public pages for projects, activities and the calendar, a dashboard for members, and private pages for officers.

It's one [Next.js](https://nextjs.org) 16 app (App Router, JavaScript, Tailwind) that serves both the pages and the API.

| Part | Service |
| --- | --- |
| Hosting and the daily reminder job | Vercel |
| Database (through Prisma) | Supabase PostgreSQL |
| Photos and receipts | A private Supabase Storage bucket |
| Email | Resend |

**Not a developer?** Read the [officer guide](docs/officer-guide.md).

## Set it up on your computer

You need [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org) 22.18 or newer. Check with `node --version`.

### 1. Get the code

```bash
git clone https://github.com/nergisRahimzade/Curiosity-Engineering-Website.git
cd Curiosity-Engineering-Website
npm ci
```

### 2. Make your `.env` file

```bash
cp .env.example .env
```

In the Windows Command Prompt, use `copy .env.example .env` instead.

`.env` holds passwords and keys. Git ignores it. Never commit it or paste it in a chat.

First choose a database.

**Option A: the team's shared database** (`ce-club-dev`). Use this if you're on the team. Ask the project lead privately for the values, or for an invite to the Supabase organization. It already has tables and sample data, so **don't run `migrate` or `db seed` on it**.

**Option B: your own database.** Use this if you're outside the team or changing the tables. Install [PostgreSQL](https://www.postgresql.org/download/), create an empty database called `ceclub`, and use:

```
DATABASE_URL=postgresql://postgres:YOUR-PASSWORD@localhost:5432/ceclub
DIRECT_URL=
```

Then fill in the rest:

| Name | What to put |
| --- | --- |
| `JWT_SECRET`, `CRON_SECRET` | A different long random text for each. Make one with `node -e "console.log(crypto.randomBytes(32).toString('hex'))"` |
| `EMAIL_DRY_RUN` | `true`, so your computer never emails real people |
| `RESEND_API_KEY`, `EMAIL_FROM` | Leave empty |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Only needed for photos and receipts. Ask the project lead. Everything else works without them |
| `SEED_*` | Option B: choose a name, email and password for your officer, set `SEED_SAMPLE_DATA=true`, and choose a `SEED_SAMPLE_PASSWORD`. Passwords need at least 12 characters. Option A: only needed for the role check below |

[`.env.example`](.env.example) explains every name.

### 3. Prepare the database code

```bash
npx prisma generate
```

**Option B only.** This creates the tables and adds sample data:

```bash
npx prisma migrate deploy
npx prisma db seed
```

### 4. Start the site

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). With sample data you can log in as your seeded officer, `sample.lead@example.com` or `sample.member@example.com`.

After pulling new code, run `npm ci` and `npx prisma generate` again.

### If something goes wrong

| You see | What to do |
| --- | --- |
| `Cannot find module '…/generated/prisma/…'` | Run `npx prisma generate` |
| The seed says this Node can't run TypeScript | Install Node 22.18 or newer from nodejs.org |
| `ECONNREFUSED` | PostgreSQL isn't running, or the port in `DATABASE_URL` is wrong |
| The shared database stopped answering | Supabase pauses free projects after about a week with little activity. Ask the project lead to restore it |
| `File storage is not configured` | Fill in the two `SUPABASE_` values |

## Check your work

```bash
npm run lint
npm run build
```

To check what each role may do on every API route, seed the sample data, keep `npm run dev` running, and in a second terminal run:

```bash
node scripts/check-roles.mjs
```

It only runs against your own computer. It needs the `SEED_*` values the database was seeded with, and any `CRON_SECRET`.

## How changes go live

1. Make a branch from `main` and open a pull request into `main`.
2. Vercel builds a **preview** link for the pull request. Previews use the shared development database.
3. The project lead reviews and merges.
4. The project lead moves finished work from `main` to the `production` branch. **That updates the live site**, so nobody else merges into `production`.

More in [Hosting on Vercel](docs/setup/vercel.md).

## Where things are

| Folder | What's in it |
| --- | --- |
| `src/app/` | Pages. Folders in `(brackets)` don't show in the web address |
| `src/app/api/` | The API |
| `src/components/` | Shared page parts. See them at `/styleguide` |
| `src/lib/` | Shared code: login, permissions, database, email, files |
| `prisma/` | Database tables, migrations and sample data |
| `scripts/` | Small tools you run by hand |
| `docs/` | Guides, the plan and handoffs |

## Guides

- [Officer guide](docs/officer-guide.md): using the site, no code
- [Supabase](docs/setup/supabase.md): the two database projects
- [File storage](docs/setup/file-storage.md): photos and receipts
- [Vercel](docs/setup/vercel.md): hosting, settings and going live
- [Email](docs/setup/email.md): reminders through Resend
- [First officer and backups](docs/setup/backups.md): weekly job
- [Accounts and handover](docs/setup/handover.md): who owns what, and what to do when officers change
- [Architecture](docs/plan/architecture.md) and [style guide](docs/style-guide.md)
- [`AGENTS.md`](AGENTS.md): rules for AI coding tools, and [how we use them](docs/AI_USAGE.md)
