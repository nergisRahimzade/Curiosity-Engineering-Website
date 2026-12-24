# The reminders timer on Azure (W5D3-BE)

A small Azure Functions app in [`azure-functions/`](../../azure-functions/). Every minute it calls
`POST /api/cron/reminders` on the site, which finds and sends the reminders that are due. It is
separate from the site: its own `package.json`, not part of `npm run lint` or `npm run build`.

**Do this in W6D2, after the site's first deploy.** Don't switch the timer on until all of these are true for
the deployed site:

- It includes PR #60 (people are marked as reminded after the email is sent, not before).
- The `notification_log` migration has run on its database.
- Email is set up ([`email.md`](email.md)).

Checked against Microsoft's docs on Dec 21, 2026.

## Settings

| Name | Value |
| --- | --- |
| `SITE_URL` | The site's final address, starting with `https://`. No redirect: the timer doesn't follow them |
| `CRON_SECRET` | The same value as in the site's App Service settings |
| `AzureWebJobsStorage` | Azure fills this in when you create the app. Leave it alone |

## Try it on your computer

You need [Azure Functions Core Tools 4](https://learn.microsoft.com/en-us/azure/azure-functions/functions-run-local)
(the `func` command, about 1.3 GB).

**Use a local database, never the shared Azure one.** On the shared one, even `EMAIL_DRY_RUN=true` marks real
people as reminded, so they won't get the real email. The command below sets the database itself, because values
typed in front of a command win over `.env`, `.env.local` and the rest.

1. Start the site with your local database's address and a made-up secret. `--port 3000` makes it stop if the
   port is taken, instead of moving to another one while the timer still calls 3000:

   ```bash
   DATABASE_URL="<local-database-url>" EMAIL_DRY_RUN=true CRON_SECRET=local-test npm run dev -- --port 3000
   ```

2. In a second terminal: `cd azure-functions`, then `npm ci`.
3. Copy `local.settings.example.json` to `local.settings.json` (git-ignored) and set `CRON_SECRET` to
   `local-test`.
4. Once the site says it's ready: `func start`. Each minute prints
   `Reminders: 0 events tried, 0 emails sent.` or the reason it failed.
   Ignore the "Unhealthy" storage lines: this timer doesn't need storage on your computer.

## Deploy it

You need Core Tools 4 (above) and the [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli) 2.60 or newer.
Replace the names in `<...>`.

1. Sign in: `az login`.
2. Create a storage account. Azure Functions requires one:

   ```bash
   az storage account create --name <storage-name> --resource-group <group> --location <region> \
     --sku Standard_LRS --allow-blob-public-access false
   ```

3. Create the app on the Flex Consumption plan, which Microsoft recommends. Use Node 24 if it's
   offered: support for Node 22 ends in April 2027.

   ```bash
   az functionapp create --name <timer-name> --resource-group <group> --storage-account <storage-name> \
     --flexconsumption-location <region> --runtime node --runtime-version 24 \
     --instance-memory 512
   ```

4. Add `SITE_URL` and `CRON_SECRET` in the Azure portal: the function app, then
   **Settings > Environment variables**. Typing the secret in the portal keeps it out of your terminal history.
5. Send the code. If you skipped "Try it", first copy `local.settings.example.json` to `local.settings.json`: the
   `publish` command reads the project's language from it. The file itself is never uploaded.

   ```bash
   cd azure-functions
   npm ci
   func azure functionapp publish <timer-name>
   ```

6. In the portal, open the function `sendReminders` and check that a run succeeds every minute.

**Cost:** one run a minute is about 44,600 runs a month. Azure bills at least 1 second per run, so at 512 MB
that is at least 22,300 GB-seconds; slow runs use more. The free monthly amount is 250,000 runs and 100,000
GB-seconds, but Microsoft's pricing page limits it to paid subscriptions, so check what Azure for Students gets.

## When a run fails

The run is marked as failed with one of these messages. The next minute's run happens anyway and
sends whatever is still due.

| Message | What to do |
| --- | --- |
| `Couldn't reach the site: ...` | The site is down, or didn't answer in 50 seconds. With `TypeError`: type `CRON_SECRET` again, it may contain a line break |
| `The site answered 401` | `CRON_SECRET` is different here and on the site |
| `The site answered 500` | See the site's log: no `CRON_SECRET` there, or the database is down |
| `The site answered 404`, or `wasn't a reminders result` | Check `SITE_URL` |
| `The site answered` any other number | See the site's log |
| `The site redirected` | Set `SITE_URL` to the final address |
| `Reminders failed for N events` | See the site's log, usually an email problem (`docs/setup/email.md`) |
| `SITE_URL ...` | A setting is missing, or `SITE_URL` doesn't start with `https://` |

**After "no answer in 50 seconds", some emails may still have gone out:** the timer stopped waiting, but the site may
still be sending, even when the next run starts. Let the next runs send what's still due. A reminder sent by hand also
goes to people who already got the automatic one, so first check the event's rows in `notification_log` and the sent
emails in Resend.

The secret never appears in these messages.
