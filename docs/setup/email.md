# Email with Resend (W5D1-BE)

The site sends event reminders through [Resend](https://resend.com). The code is in
`src/lib/email.js`; it calls Resend's HTTP API with `fetch`, so there's no npm package for it.

## 1. Create the account

- Sign up on a **club email**, not a personal one (as the architecture doc asks), so the account
  stays with the club when officers change.
- Free plan (checked Dec 21, 2026): **100 emails a day** (the day resets at midnight UTC) and
  **3,000 a month**. One event uses 1 day-before reminder × its recipients, plus manual sends
  and re-sends when an event moves. Recipients are the project's people for a project meeting,
  and the people who answered the RSVP form for every other event (Backend 4).
  Paid plans have no daily limit.

## 2. Verify a sending domain

- In Resend, add the domain the emails come from and add the DNS records it shows at your
  domain host. Wait until Resend shows it as verified.
- Without a verified domain, Resend's test sender (`onboarding@resend.dev`) only delivers to the
  account's own address. That's fine for a first test, not for reminders.

## 3. Create an API key

- Make a key with **sending access only**. Copy it once; Resend won't show it again.
- Put it in `.env` (never commit it, never in a `NEXT_PUBLIC_` variable):

```
RESEND_API_KEY=re_...
EMAIL_FROM=CE Club <reminders@your-verified-domain>
```

- For production, add the same two names in Vercel, for **Production** only ([Hosting on Vercel](vercel.md)).

## 4. Test it

```
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/send-test-email.mjs you@example.com
```

It prints `Sent. Resend email id: …`, or the reason Resend refused (wrong key, unverified domain,
quota used up). This really sends one email.

## Working without a key

Set `EMAIL_DRY_RUN=true` in `.env`. Nothing is sent; the server logs
`EMAIL_DRY_RUN: would send N email(s): "<subject>"` instead. **Never set it in production**:
reminders would be logged as sent while nobody gets them.
