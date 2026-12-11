<!-- W3D3-FE: Activities page with photos and shared image upload component handoff. -->
# Handoff — W3D3-FE Frontend: Activities page with photos; shared image upload component

**Branch:** `W3D3-FE` (from `main` @ `a80c8ae`, which includes W3D3-BE #25 and W3D2-FE #26)
**Plan task:** "Activities page with photos; shared image upload component"
**Status:** Implemented. Lint and build pass. Checked against a throwaway local database
(`prisma dev`) with the real pages, API routes and permission helpers; successful uploads are
**mocked** because Azure Blob Storage isn't configured (see "Depends on"). Not committed.

## What's done

- **`/activities`** (`src/app/(public)/activities/page.js`, `error.js`): replaces the placeholder.
  - The `h1` and intro are the static shell; the list streams in behind `<Suspense>` (required with
    `cacheComponents`) with a skeleton and a "Loading activities…" status.
  - `src/components/activities/ActivityList.js` calls `getActivities()` (W3D3-BE) and keeps the
    backend's order (date newest first, then id). Each activity is an `<article>` with an `h2`
    title, `<time dateTime="2026-03-14">Mar 14, 2026</time>`, and the description with its line
    breaks kept (`whitespace-pre-line`). Long words wrap instead of widening the page.
  - Dates are date-only, so they're formatted in UTC: `2026-01-01` shows **Jan 1, 2026** on a
    Pacific-time machine, not Dec 31.
  - Photo beside the text on wider screens, above it on phones. Activities without a photo get the
    full width, not an empty grey box.
  - `ActivityPhoto.js` (client): `<Image unoptimized>` with alt `Photo from <title>`. If the photo
    fails to load (blob gone, storage down) it shows "Photo unavailable". Next replays errors
    that happened before hydration, so a photo broken on first load is caught too.
  - **Empty:** "No activities yet", only after a successful read.
  - **Error:** a failed read is not caught in the list; it throws to `error.js` ("Activities
    couldn't load", `role="alert"`, its own tab title, **Try again** with Next 16's `retry()`).
    A failure never looks like an empty list, and there is no sample data.
- **`src/components/ImageUpload.js`** (new, client): shared uploader for a record that **already
  exists**. Props: `uploadUrl`, `currentImageUrl`, `imageAlt`, `recordName` ("project",
  "activity"), optional `label`, `deniedText`, `onUploaded`, and `send` (the real `fetch` by default;
  the style guide passes a fake).
  - Contract (W3D3-BE): `POST` `FormData` with exactly one field, `file`; `201 { imageUrl }`.
    No `Content-Type` header is set: the browser adds the multipart boundary.
  - Browser check before sending (server stays authoritative): empty file, type not JPEG/PNG/WebP
    (the message mentions HEIC, GIF and SVG), over 5 MiB (`MAX_PHOTO_BYTES` imported from the
    Prisma-free `src/lib/photo-upload.js`, so the limit lives in one place). A file the browser
    can't decode as an image is caught by the preview and can't be uploaded.
  - States: current photo (or "No photo yet" / "couldn't be loaded") → selected photo preview with
    name and size → **Upload photo** / **Cancel** → "Uploading photo…" → "Photo uploaded." or a
    failure message with **Try again** (the file stays selected).
  - One upload at a time (`sendingRef`): extra clicks or Enter do nothing; buttons are
    `aria-disabled` (not `disabled`, which drops focus); the file input is disabled while uploading.
  - Failure messages (focus moves to them): 400 (file refused), 401 (login expired + **Log in
    again** in a new tab), 403 (`deniedText`), 404 (record gone or archived), 413 (too large),
    500/other (couldn't be stored), network failure, and a 2xx without a site-relative `imageUrl`.
  - **Refresh after success:** the API returns the same address as before
    (`/api/projects/3/image`), so the uploader shows `…/image?v=<time>` to make the browser fetch
    the new photo. It never calls `router.refresh()` and never reloads, so unsaved edits elsewhere
    on the page stay.
  - The preview's object URL is created when the preview `<img>` appears and revoked when it goes
    (React 19 ref cleanup). That also covers Next keeping the page hidden after you navigate away.
  - No Azure credentials, SAS URLs or server-only modules in client code.
- **Project editor** (`src/app/projects/[id]/overview/page.js`): new **Photo** section above
  "Public information", outside both forms, posting to `/api/projects/[id]/image`. The page's
  existing checks still decide who sees it (lead of this project or officer).
- **Style guide** (`src/app/styleguide/ImageUploadDemo.js`): "Image upload" demo with a fake `send`
  that alternates success (the site icon stands in) and a 500. Nothing is sent to the server.
- **`SaveForm.js`:** `FormProblem` takes an optional `retryVerb` (default "save") so the uploader's
  401 message says "come back to this tab and upload again". No other change.
- `ProjectInfoForm.js`: header comment updated (the photo now has its own section). No code change.

## Depends on

- **Azure Blob Storage isn't configured** (`AZURE_STORAGE_ACCOUNT_URL`,
  `AZURE_STORAGE_PHOTO_CONTAINER`, Azure login; see `docs/setup/azure-photos.md`, W3D3-BE). Until
  it is, every authorized upload and every photo read answers **500**: the uploader says "The photo
  couldn't be stored, so nothing changed", and pages show "Photo unavailable". **No real upload
  has succeeded yet.** Please repeat the upload checks below once storage is set up.
- Activity create/edit screens (and so the first real activity uploads from the UI) are W3D5-FE.
  Upload needs an existing record; no placeholder records are created.

## Decisions to check with the team

- **Alt text:** there's no alt-text column (W3D3-BE handoff). Activities use `Photo from <title>`,
  the project editor `Photo of the <title> project` (same as the public detail page). A descriptive
  `image_alt` column would need a backend migration. **Nergis**, worth adding?
- **Backend notes (not changed, backend-owned):**
  - A photo replacement returns the same URL as before; the frontend adds `?v=`. If the API
    returned a versioned URL (e.g. the blob name), every page would refresh naturally.
  - Missing Azure configuration answers `500 "Unable to load or save projects…"` and logs
    "Projects API failed" even on activity routes (shared `failure()` in `project-api.js`).
  - The officer-only activity route answers **404** for a missing activity, but the project route
    answers **403** to a non-officer for a missing project (membership checked first), by design.
- The uploader's size limit is "5 MB" in messages (computed as 5 × 1,048,576 bytes, like the server).

## Things the next person should know

- **W3D5-FE (officer activity forms):** after creating an activity (`POST /api/activities` →
  `201 { activity }`), render
  `<ImageUpload uploadUrl={`/api/activities/${activity.id}/image`} currentImageUrl={activity.imageUrl} imageAlt={`Photo from ${activity.title}`} recordName="activity" deniedText="Only officers can change activity photos, so the photo wasn't uploaded." />`.
  Keep it outside the text `<form>` (forms can't be nested).
- Don't put `"use cache"` on `getActivities()` reads without asking backend: the read is
  request-time on purpose (W3D3-BE).
- Use photo URLs from the API as they are, with `<Image unoptimized>` or a plain `<img>`. No
  `remotePatterns`, public containers, SAS URLs or storage CORS: photos are served by the app,
  which checks who may see private project photos on every request.

## Verification

Run on 2026-12-06 on Coby's Mac.

- **`npm run lint`:** 0 problems. **`npm run build`:** passes; `/activities` is partial prerender (◐).
- **Setup:** `next start` (production build) on `localhost:3100` against a **throwaway local
  database** from `npx prisma dev` (Prisma's local Postgres, no Azure), migrated with
  `prisma migrate deploy` and filled by a scratch script: 4 users (member, lead of projects 1–2,
  lead of project 3, officer), 3 projects (public with photo link, **private** with photo link and a
  marker word, public without photo), 5 activities (2 with photo links, two on the same date, one
  on Jan 1, one with a very long title and description). Login cookies were throwaway JWTs signed
  with a throwaway `JWT_SECRET`. No Azure variables were set. Database and scratch files deleted
  afterwards.
- **Activities page (real):** order Same-day B → Same-day A → Mar 14 → Jan 1 → Oct 20, 2025 (date
  desc, then id desc); `Jan 1, 2026` shown for `2026-01-01`; photos only on the two activities that
  have one; real photo route → 500 (no Azure) → "Photo unavailable" on both; line breaks kept; long
  title wraps; 1280px and 390px no sideways scroll; headings h1 → h2; **axe 0 violations** (both
  widths).
- [MOCKED] photo route returning a PNG → both photos load with their alt text, both widths.
- **Empty (real):** activities table emptied → "No activities yet", no alert.
- **Error (real):** database server stopped → "Activities couldn't load" (`role="alert"`, tab
  title set), not the empty state; database restarted, **Try again** pressed with the keyboard →
  list came back.
- **Permissions (real, curl with multipart upload):**
  - Activity upload: visitor 401, member 403, project lead 403, officer passes the checks and
    reaches storage (500, no Azure).
  - Project 1 upload: visitor 401, member of project 1 403, other project's lead 403, its lead and
    officer reach storage (500).
  - **Private project 2 photo GET:** visitor 401, member 403, other lead 403; its lead and officer
    pass the check and reach storage (500). The private project's name and marker never appeared
    on `/projects`.
  - Missing records: officer → 404 (activity and project); a lead → 403 for a project they don't lead.
  - Server-side validation: SVG → 400, 5.05 MiB → 413.
  - Database checked afterwards: no `image_url` changed by any failed upload.
- **Uploader in the project editor (lead of project 1; Chrome headless through `dev-browser`):**
  - Unsaved text typed in Title and Goals first; still there after every step below, including
    success. URL never changed.
  - SVG, GIF, empty and 5.05 MB files → the right message under the input (`aria-invalid`,
    `aria-describedby`), no preview, no Upload button. Random bytes named `.png` → "can't be opened
    as a photo".
  - Valid PNG → preview + name/size + Upload photo / Cancel.
  - **Real upload** → server 500 (storage not configured) → "The photo couldn't be stored…",
    focus on the message, button reads **Try again**, file still selected. The request was
    `multipart/form-data; boundary=…` set by the browser, and passing the server's file checks
    shows it held exactly one valid `file` field.
  - [MOCKED] 400, 401 (with Log in again link), 403, 404, 413, network failure, and a 201 with a
    foreign URL → the matching message, focused, file kept.
  - [MOCKED] slow 201: three clicks + Enter during the upload → **1** POST; "Uploading photo…",
    file input disabled, buttons `aria-disabled`. Then "Photo uploaded.", preview gone, input
    cleared and focused, current photo now `/api/projects/1/image?v=<time>` and loaded ([MOCKED]
    image).
  - Keyboard: Tab from the file input → Upload photo → Cancel; Enter on Cancel clears the
    selection and focus returns to the input.
  - 1280px and 390px with a file selected: no sideways scroll, **axe 0 violations**, headings
    h1 → h2 (Photo, Public information, Private overview).
- **Regression:** member and other lead on `/projects/2/overview` → "You can't edit this project",
  no uploader, no private name; `/projects` lists only the two public projects; `/projects/1`
  renders; style guide demo uploads (fake) with axe 0 violations.
- **Not verified:** any real upload or photo download from Azure (not configured), a real officer
  activity upload from the UI (W3D5-FE), Safari/Firefox, a real phone, a real screen reader, and
  object URL revocation beyond reading the code.

## Next up

W3D4-FE: Calendar page with a calendar library, plus a list view for phones.
