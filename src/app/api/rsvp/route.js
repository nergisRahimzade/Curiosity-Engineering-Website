// W4D4-BE: RSVP forms: officers list every form and create new ones.
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { readBody } from "@/lib/project-api";
import {
  createFormSchema, formSelect, formOrder, toForm, toFormData, respond, invalidForm, conflict, rsvpFailure, recheckOfficer,
} from "@/lib/rsvp";

const ONE_PER_EVENT = "This event already has an RSVP form. Edit that one instead.";

// GET /api/rsvp → 200 { forms }, newest event first, each with its responseCount.
export async function GET() {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  try {
    const rows = await prisma.rsvpForm.findMany({ select: formSelect, orderBy: formOrder });
    return respond({ forms: rows.map((row) => toForm(row, { forOfficer: true })) });
  } catch (error) { return rsvpFailure(error); }
}

// POST /api/rsvp: { eventId, title, questions, closesAt? } → 201 { form }.
export async function POST(request) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const body = await readBody(request, createFormSchema, invalidForm);
  if (body.response) return body.response;

  try {
    return await prisma.$transaction(async (tx) => {
      const problem = await recheckOfficer(tx, auth.user.id);
      if (problem) return problem;
      // FOR SHARE: the event can't be deleted while the form is being created.
      const events = await tx.$queryRaw`SELECT id FROM events WHERE id = ${body.data.eventId} FOR SHARE`;
      if (!events.length) return invalidForm([{ path: ["eventId"], message: "No event has this ID." }]);
      if (await tx.rsvpForm.findUnique({ where: { eventId: body.data.eventId }, select: { id: true } })) return conflict(ONE_PER_EVENT);
      const row = await tx.rsvpForm.create({ data: toFormData(body.data), select: formSelect });
      return respond({ form: toForm(row, { forOfficer: true }) }, 201);
    });
  } catch (error) {
    // Two officers creating a form for the same event at once: the unique key stops the second.
    if (error?.code === "P2002") return conflict(ONE_PER_EVENT);
    return rsvpFailure(error);
  }
}
