// W4D5-BE: "My upcoming RSVPs" for the signed-in user's dashboard: every RSVP
// form whose event hasn't ended yet, with whether I've answered it.
import { requireUser } from "@/lib/permissions";
import { getMyRsvps, respond, rsvpFailure } from "@/lib/rsvp";

// GET /api/me/rsvps → 200 { forms }, soonest event first, each with { answered, isOpen }.
export async function GET() {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  try {
    return respond({ forms: await getMyRsvps(auth.user.id) });
  } catch (error) { return rsvpFailure(error); }
}
