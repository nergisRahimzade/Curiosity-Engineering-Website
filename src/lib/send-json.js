// W4D5-FE: Send JSON to one of our API routes from a client component.
// Returns { status, data }; status 0 = the server couldn't be reached, and
// data is null when the reply had no JSON (204, or a host error page).
// (Same idea as the local helper in MeetingNotes.js, shared for the RSVP pages.)
export async function sendJson(url, method, body) {
  try {
    const res = await fetch(url, {
      method,
      cache: "no-store",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    return { status: res.status, data };
  } catch {
    return { status: 0, data: null };
  }
}
