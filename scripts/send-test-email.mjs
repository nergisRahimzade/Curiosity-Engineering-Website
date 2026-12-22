// W5D1-BE: Send ONE test email through Resend, to check that RESEND_API_KEY
// and EMAIL_FROM in .env work. This really sends an email (it contacts Resend).
//
//   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/send-test-email.mjs you@example.com
//
// Resend remembers each exact email for 24 hours and won't send an identical
// one twice, so the message includes the current time.
import "dotenv/config";
import { EmailError, sendEmail } from "../src/lib/email.js";

const to = process.argv[2];
if (!to) {
  console.error("Usage: node scripts/send-test-email.mjs <your email address>");
  process.exit(1);
}

const now = new Date().toISOString();
try {
  const { id } = await sendEmail({
    to,
    subject: "CE Club website: test email",
    text: `If you can read this, the website can send email. Sent at ${now}.`,
    html: `<p>If you can read this, the website can send email.</p><p style="color:#4b5563">Sent at ${now}.</p>`,
  });
  console.log(id ? `Sent. Resend email id: ${id}` : "Dry run (EMAIL_DRY_RUN=true): nothing was sent.");
} catch (error) {
  console.error(error instanceof EmailError ? error.message : error);
  process.exit(1);
}
