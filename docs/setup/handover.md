<!-- Backend 10: accounts and handover. This repo is public: no emails, passwords or keys in this file. -->
# Accounts and handover

For the officers and project lead who take over the site. **This page is public**, so it never holds an email address, password or key.

## Accounts

_Confirm this table with the project lead before launch. Last checked December 29, 2026._

| Account | What it's for | Who owns it now |
| --- | --- | --- |
| Club Gmail | Signing in to the accounts below | The club. **To fill in:** who has the password |
| GitHub repo | The code | Nergis's personal account |
| Vercel | Hosting | **To confirm:** Nergis's account |
| Supabase | Database and files | The club's account |
| Resend | Email | **To confirm:** the club Gmail |
| Domain | Email, and a nicer address | None yet |
| Password manager | Every secret below | **To choose** |
| Private drive | Weekly backups | **To choose** |

## Secrets to pass on

Keep these in the club's password manager, never in a chat:

- The club Gmail password and its recovery codes
- Both Supabase database passwords and secret keys
- Production `JWT_SECRET` and `CRON_SECRET`
- The Resend API key

## How to move each account

- **Club Gmail:** change the password, the recovery phone and the recovery email. Do this first, because it can reset the others.
- **GitHub:** repo → **Settings → General → Transfer ownership**. A GitHub organization owned by the club is better than one person's account. Afterwards, check that Vercel is still connected.
- **Supabase:** organization → **Team** → invite the new person as **Owner**. Once they accept, the old owner can leave. ([Supabase's guide](https://supabase.com/docs/guides/platform/project-transfer/transfer-ownership))
- **Resend:** **Settings → Team** → invite the new person as **Admin**. ([Resend's guide](https://resend.com/docs/dashboard/settings/team))
- **Vercel:** project → **Settings → General → Transfer**. ([Vercel's guide](https://vercel.com/docs/projects/transferring-projects)) Moving between two free accounts may not work. If it doesn't, import the GitHub repo in the new account and enter the [settings](vercel.md) again. The `.vercel.app` address may change.
- **Domain:** once there is one, buy it on the club's account and turn on auto-renew.

## When officers change

1. The old officer makes the new person an officer on the site ([officer guide](../officer-guide.md#make-someone-an-officer)).
2. Move the accounts above.
3. Show the new person how to do the [weekly backup](backups.md), and put their name in that guide.
4. The new person logs in to every account **before** the old one leaves.
5. Remove people who left from GitHub, Vercel, Supabase and Resend, and change them back to **Member** on the site.
6. Change the secrets they knew. A new `JWT_SECRET` logs everyone out once, which is fine.

## Regular jobs

| When | What |
| --- | --- |
| Every week | [Back up](backups.md) the database and files |
| Every term | Restore a backup to check it, and review who has access |
| During breaks | Open the site now and then, so Supabase doesn't pause it |
| April 2031 | Replace Supabase's certificate ([Supabase](supabase.md)) |

## Azure clean-up

The site used Azure before December 2026.

- [ ] Production has run for a few days
- [ ] Nobody's `.env` still points to Azure
- [ ] Anything worth keeping is saved
- [ ] The Azure resources are deleted

The college deletes the Azure subscription by **January 15, 2027**, so finish before then.
