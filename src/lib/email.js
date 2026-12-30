// W5D1-BE: Send email through Resend (Nergis, Dec 21, 2026). SERVER ONLY.
//
//   await sendEmail({ to, subject, text, html });          // one email
//   await sendEmailBatch([{ to, subject, text, html }, …]); // up to 100, one per person
//
// It calls Resend's HTTP API with fetch, so no new npm package is needed.
// Only relative imports, so scripts/send-test-email.mjs can use it with plain Node.
//
// Settings (.env): RESEND_API_KEY, EMAIL_FROM. With EMAIL_DRY_RUN=true nothing
// is sent; it only logs how many emails would have gone out.
import { createHash } from "node:crypto";
import { z } from "zod";

const RESEND_URL = "https://api.resend.com/emails";
// Resend's limit for one batch call.
export const MAX_BATCH = 100;
// A hung request must not keep the reminders job running forever.
const TIMEOUT_MS = 15_000;

const messageSchema = z.object({
  to: z.string().trim().email(),
  subject: z.string().trim().min(1).max(200),
  text: z.string().min(1),
  html: z.string().min(1).optional(),
}).strict();
const batchSchema = z.array(messageSchema).min(1).max(MAX_BATCH);

// Thrown for every failed send. `status` is Resend's HTTP status (0 = no answer),
// `retryAfter` (seconds) is set on a 429.
export class EmailError extends Error {
  constructor(message, { status = 0, retryAfter = null } = {}) {
    super(message);
    this.name = "EmailError";
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

// Frontend 4: how email is set up here, as one word the officer notifications
// page can show: "dry_run" (only logged), "live" or "not_set_up". It never
// returns the key itself.
export function emailMode() {
  if (process.env.EMAIL_DRY_RUN === "true") return "dry_run";
  return process.env.RESEND_API_KEY && process.env.EMAIL_FROM ? "live" : "not_set_up";
}

// Read the settings on each call, so a missing key shows up as a clear error.
function settings() {
  const mode = emailMode();
  if (mode === "not_set_up") {
    throw new EmailError("Email isn't set up: set RESEND_API_KEY and EMAIL_FROM (or EMAIL_DRY_RUN=true).");
  }
  return { dryRun: mode === "dry_run", apiKey: process.env.RESEND_API_KEY, from: process.env.EMAIL_FROM };
}

// One email. Returns { id } (null in a dry run).
export async function sendEmail(message) {
  const [result] = await sendEmailBatch([message]);
  return result;
}

// Up to 100 emails, each to ONE person, so nobody sees the other addresses.
// Returns [{ id }] in the same order. Throws EmailError if Resend refuses.
export async function sendEmailBatch(messages) {
  const list = batchSchema.parse(messages);
  const { dryRun, apiKey, from } = settings();
  if (dryRun) {
    // Count and subject only: never log addresses.
    console.info(`EMAIL_DRY_RUN: would send ${list.length} email(s): "${list[0].subject}"`);
    return list.map(() => ({ id: null }));
  }

  const body = JSON.stringify(list.map((m) => ({ from, to: [m.to], subject: m.subject, text: m.text, html: m.html })));
  let res;
  try {
    res = await fetch(`${RESEND_URL}/batch`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        // Resend refuses requests without a User-Agent.
        "User-Agent": "ce-club-website/1.0",
        // Same emails again (e.g. a retry after a timeout) → Resend doesn't send
        // them twice. It remembers the key for 24 hours.
        "Idempotency-Key": `batch/${createHash("sha256").update(body).digest("hex")}`,
      },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new EmailError(`Resend could not be reached (${error?.name ?? "error"}).`);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // Resend's `name` is a fixed code like "rate_limit_exceeded"; its message
    // could repeat an address, so it isn't logged.
    const retryAfter = Number(res.headers.get("retry-after")) || null;
    throw new EmailError(`Resend refused the emails: ${res.status} ${data?.name ?? ""}`.trim(), { status: res.status, retryAfter });
  }
  return (data?.data ?? []).map((row) => ({ id: row.id ?? null }));
}
