# Handoff — Backend 2: photos and receipts on Supabase Storage

**Branch:** `backend-2-supabase-storage` (from `backend-1-supabase-dev-db`, PR 67)
**Plan task:** "Move photos and receipts to Supabase Storage" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** Done. Merge PR 67 first.

## What's done

- `src/lib/blob-storage.js`: rewritten with `uploadFile`, `downloadFile` and `deleteFile`, plus `storedPath`, which checks that a saved path belongs to its record.
- `src/lib/record-photo.js` and the expense receipt route use them. Permission checks, replies and headers are unchanged.
- The database stores a path such as `activities/3/<random>.jpg`, not a full link. No migration.
- The upload limit is 4 MB (was 5), because Vercel refuses requests over 4.5 MB.
- Added `@supabase/supabase-js`; removed `@azure/identity`, `@azure/storage-blob` and their line in `next.config.mjs`.

## Setup

Run `npm ci`, then add `SUPABASE_URL` and `SUPABASE_SECRET_KEY` to `.env`. See [`docs/setup/file-storage.md`](../setup/file-storage.md).

## Decisions to check with the team

- The bucket also refuses other file types. That's a second check beyond the plan.
- The "5 MB" text in `ImageUpload.js`, `ReceiptUpload.js` and the officer guide now says 4 MB. The plan gives that to Frontend 2, but the pages share the server's limit, so the old text became wrong. **Frontend 2 still has to shrink photos.**

## Things the next person should know

- Photos saved on Azure weren't copied. The new database has no photo links, so nothing on the site points to them. Los Rios deletes the Azure subscription by Jan 15, 2027.
- Replacing a photo or receipt keeps the old file, as before. The free plan has 1 GB in total.

## Verification

- `npm run lint` and `npm run build`: pass
- `node scripts/check-roles.mjs`: all 80 rows match the plan
- Real uploads through the local site to `club-files` (15 checks, script not committed, test files deleted): a PNG and a PDF upload and open again unchanged; a member gets `403` and a visitor `401` on a receipt; the file's Supabase address doesn't open without the key; exactly 4 MB is accepted and one byte more gets `413`; a fake PNG gets `400`; a missing file gets `404`
- The secret key isn't in the browser's files
- In a browser: 0xjeji uploaded a 2.2 MB JPEG on `/officer/activities`, and it is in the bucket and on the site (test activity 7, still in the dev database)
- **Not checked:** the receipt upload page in a browser, WebP uploads, Vercel

## Next up

Backend 3: the first Vercel preview. It needs both Supabase values in Vercel's Preview settings.
