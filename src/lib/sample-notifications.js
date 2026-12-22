// W5D2-FE: MOCK SEND for /officer/notifications. Nothing here sends an email.
//
// The events and the "already sent" counts on that page are real. Only the
// manual send is faked, because the email helper (W5D1-BE) and a route for
// officers to send with don't exist yet. To connect the real thing:
//   1. sendReminder() → sendJson() (send-json.js) to the new route. Suggested:
//      POST /api/events/[id]/reminders, answering { sent: <number of people> }.
//   2. In NotificationsManager.js, say how many people were emailed.
//   3. Delete this file and the "Sending isn't connected yet" notice on the page.

// Answers with an HTTP-style status, so the page already handles refusals the
// way it will with the real API.
export async function sendReminder({ startsAt }) {
  // A short wait, so "Sending…" can be seen like with a real request.
  await new Promise((resolve) => setTimeout(resolve, 400));
  // The page may have been open for a while: a reminder is no use once the event has begun.
  if (new Date(startsAt).getTime() <= Date.now()) return { status: 409 };
  return { status: 200 };
}
