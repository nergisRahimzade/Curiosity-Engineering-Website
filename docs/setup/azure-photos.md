<!-- W3D3-BE: Manual Azure development photo setup. -->
> **Replaced in Backend 2.** The site no longer uses Azure for files. See [`file-storage.md`](file-storage.md).

# Azure photo storage

1. In your development Azure subscription, create or select a StorageV2 account. Keep anonymous blob access disabled. Do not reuse a production account for testing.
2. Create a container named `club-photos` with private access. The app does not create containers.
3. Grant your development identity **Storage Blob Data Contributor**, preferably scoped to this container. Azure role assignments may take time to propagate.
4. Install Azure CLI if necessary, then run `az login` and select the correct subscription with `az account set --subscription <subscription-id>`. These commands sign you into Azure; do not paste tokens into the repository.
5. Set these entries in your ignored `.env`:
   - `AZURE_STORAGE_ACCOUNT_URL=https://<account-name>.blob.core.windows.net`
   - `AZURE_STORAGE_PHOTO_CONTAINER=club-photos`
6. Confirm local network access to the storage account and Azure PostgreSQL. If the PostgreSQL firewall blocks your current IP, update its development firewall rule.
7. Restart Next.js. Register/log in using the existing club auth, and test as an officer. Create an activity, then POST multipart FormData with one `file` field to `/api/activities/<id>/image`. JPEG, PNG and WebP only, maximum 5 MiB. Create records before uploading photos.
8. Verify GET `/api/activities/<id>/image` returns the image. Test project uploads as both a lead and officer; private project image reads require one of these roles. Archived project images return 404.

At deployment (W6D1), enable App Service's managed identity, grant that identity the same container-scoped role, and add the two configuration values to App Service settings. No storage account key is needed. `DefaultAzureCredential` uses your Azure CLI identity locally and the managed identity on Azure.

Keep this container private. Receipt uploads are a separate W4D3 task and must not inherit public activity-photo access.

Photo replacements use new unique blob names. Previous blobs are retained to avoid breaking references; periodic orphan cleanup is future work. Failed database saves trigger best-effort deletion of the newly uploaded blob only. Monitor storage usage.

Frontend: use the app image URL returned by the upload response, never an Azure access token. Use a plain img or Next Image with `unoptimized` so permission-checked images do not enter the image optimizer cache. No remotePatterns or browser-to-Azure CORS changes are needed.
