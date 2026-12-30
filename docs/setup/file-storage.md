<!-- Backend 2: replaced the Azure photo guide. -->
# File storage (Supabase)

Photos and receipts are kept in a private Supabase Storage bucket. The site reads and writes them on the server, after checking who is asking.

## Use the shared development bucket

1. Ask for `SUPABASE_URL` and `SUPABASE_SECRET_KEY` privately, and add them to your ignored `.env`.
2. Restart `npm run dev`.
3. Log in as an officer, open an activity and upload a photo.

The secret key can open and delete every file. Never commit it, share it in a group chat or put it in a `NEXT_PUBLIC_` variable.

## Create a bucket (for production)

In Supabase, open **Storage → New bucket**:

| Setting | Value |
| --- | --- |
| Name | `club-files` |
| Public bucket | Off |
| Restrict file size | 4 MB |
| Restrict MIME types | `image/jpeg, image/png, image/webp, application/pdf` |
| Object versioning | Off |

The key is under **Project Settings → API Keys** and starts with `sb_secret_`.

## If a key leaks

Create a new secret key on the same page, put it in `.env` and in [Vercel](vercel.md), check that a photo opens, then delete the old key. Tell everyone who runs the site.

## Accepting another file type

Change it in three places: `src/lib/photo-upload.js`, `src/lib/blob-storage.js` and the bucket's MIME types.
