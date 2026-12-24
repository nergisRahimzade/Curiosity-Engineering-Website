// W5D3-BE: The reminders timer (architecture, "Notifications"). Every minute it
// calls the site's POST /api/cron/reminders, which finds and sends what's due.
//
// A failed run throws, so Azure lists it as failed. The next minute's run still
// happens, and the site sends whatever is still due.
import { app } from "@azure/functions";

// Give up before the next minute's run.
const TIMEOUT_MS = 50_000;
const NO_ANSWER = `no answer in ${TIMEOUT_MS / 1000} seconds`;

const HINTS = {
  401: "CRON_SECRET here and on the site are different.",
  404: "Check SITE_URL.",
  500: "Check the site's log: its CRON_SECRET may be missing, or the database may be down.",
};

app.timer("sendReminders", {
  schedule: "0 * * * * *", // second 0 of every minute
  // No need to remember missed runs in storage: the site sends late reminders anyway.
  useMonitor: false,
  handler: async (_timer, context) => context.log(await callSite()),
});

async function callSite() {
  const url = remindersUrl();
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
      // Following a redirect could turn the POST into a GET.
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    // Only the error's name or code: its message can repeat the secret header.
    const reason = error.name === "TimeoutError" ? NO_ANSWER : error.cause?.code ?? error.name;
    throw new Error(`Couldn't reach the site: ${reason}.`);
  }
  if (res.status >= 300 && res.status < 400) throw new Error(`The site redirected (${res.status}). Set SITE_URL to its final address.`);
  if (!res.ok) throw new Error(`The site answered ${res.status}. ${HINTS[res.status] ?? ""}`.trim());

  const result = await res.json().catch((error) => {
    // The time limit also covers an answer that starts but never finishes.
    if (error.name === "TimeoutError") throw new Error(`Couldn't reach the site: ${NO_ANSWER}.`);
    return null;
  });
  const { sent, reminders, failed } = result ?? {};
  // Check the counts too: they go in the log, so they must be numbers, not text from the site.
  if (!Array.isArray(reminders) || !Number.isInteger(sent) || !Number.isInteger(failed)) throw new Error("The site's answer was cut off or wasn't a reminders result. Check SITE_URL and the site's log.");
  // "tried", not "due": the site stops early when the email limit is reached.
  const summary = `${reminders.length} events tried, ${sent} emails sent`;
  if (failed > 0) throw new Error(`Reminders failed for ${failed} events (${summary}). See the site's log.`);
  return `Reminders: ${summary}.`;
}

// The secret travels in a header, so only https is allowed, except on your own machine.
function remindersUrl() {
  const { SITE_URL, CRON_SECRET } = process.env;
  if (!SITE_URL || !CRON_SECRET) throw new Error("SITE_URL and CRON_SECRET must both be set.");
  const url = URL.canParse(SITE_URL) ? new URL("/api/cron/reminders", SITE_URL) : null;
  const local = url?.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
  if (url?.protocol !== "https:" && !local) throw new Error("SITE_URL must start with https://.");
  return url;
}
