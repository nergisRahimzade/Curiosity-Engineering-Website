<!-- W3D3-BE: Activities and private Azure photo upload handoff. -->
# Handoff ? W3D3-BE

**Branch:** W3D3-BE from `6b85109` (merged W3D2).
**Plan task:** Activities API; image upload to Azure Blob Storage, save the link.
**Status:** Implemented locally; Azure configuration and live integration verification pending. Not committed or pushed.

## What's done

- GET /api/activities -> { activities }, ordered date descending then ID descending. GET /api/activities/[id] -> { activity } or 404. Public reads return date-only strings and app image URLs.
- POST /api/activities (officer) accepts title, description, date; returns 201 { activity }. PATCH /api/activities/[id] (officer) partially updates those fields. Strict validation rejects unknown fields, empty updates, invalid dates and IDs. Text limits: title 200, description 10000. No delete endpoint.
- POST /api/activities/[id]/image (officer), POST /api/projects/[id]/image (officer or project lead): multipart file upload, 201 { imageUrl }. Upload attaches the canonical Azure URL to the existing record. Request body bounded while reading, file limited to 5 MiB. JPEG/PNG/WebP signatures and declared MIME must match; SVG rejected. Signature checks are not a complete raster decoder or malware scan.
- GET on those image routes serves private blobs through the app. Activity images are public. Project images are public only for public nonarchived projects; officers/leads may read private project images. no-store prevents persistent delivery caching; project Next Image instances use unoptimized.
- Shared Azure SDK client uses DefaultAzureCredential; no keys or SAS tokens stored in database. Permissions and record state rechecked after upload before attachment, under a row lock. Failed saves attempt cleanup of only the new blob. Old images retained; no automatic blob garbage collection.
- Database stores canonical Azure location; public activity/project read functions translate it to an application image route. Regular activity writes cannot supply arbitrary image URLs.

## Setup

Added @azure/storage-blob and @azure/identity as authorized by the implementation plan. Run npm ci after pulling. No schema migration. New config names: AZURE_STORAGE_ACCOUNT_URL, AZURE_STORAGE_PHOTO_CONTAINER. Follow docs/setup/azure-photos.md for private container creation, role grants and az login. Production setup remains W6D1.

## Decisions and limitations

Private containers/application delivery chosen to respect private project visibility. Archived projects remain excluded pending the earlier archive policy. No alt-text column added; coordinate descriptive image text with Coby or agree a future migration. Retained replacement blobs incur storage until cleanup is implemented. Uploads do not resize images.

## Frontend impact

Owner: Coby. W3D3-FE still builds the activities page and shared upload control. Server components can call getActivities(); wrap uncached reads in Suspense. Create record first, then upload one file. Use app-returned image URLs with plain img or unoptimized Next Image. Existing project grid/detail Image components were changed to unoptimized to respect delivery authorization. No public Azure container, remotePatterns or storage CORS setup is required.

## Verification

- Upload assertions passed: valid PNG, MIME mismatch, SVG rejection, oversized file.
- npm.cmd run lint and production build pass; git diff --check passes. Azure SDK packages are externalized in next.config.mjs because bundling Azure Identity OS tooling caused a Windows Turbopack failure.
- Production HTTP checks pass: visitor activity POST/PATCH and both image POST routes return 401; invalid activity/image IDs return 400.
- Live Azure upload, persistence, cleanup, full signed-in role matrix and browser checks pending manual configuration. No Azure resources provisioned or database fixtures created.

## Next up

Configure development storage and credentials, complete live role/upload checks before merge. W3D4-BE adds the events API.
