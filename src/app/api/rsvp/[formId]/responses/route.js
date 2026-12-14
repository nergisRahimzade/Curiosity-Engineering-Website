// W4D5-BE: Every response to one RSVP form, for officers (architecture,
// "rsvp_responses": officers see all; members see only their own, through
// /api/rsvp/[formId]/response).
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { parseProjectId as parseId } from "@/lib/projects";
import {
  formSelect, toForm, responseSelect, responseOrder, toResponse, respond, badFormId, formNotFound, rsvpFailure,
} from "@/lib/rsvp";

// GET /api/rsvp/[formId]/responses → 200 { form, responses }, oldest answer
// first. The form comes along so each answer can be shown under its question.
export async function GET(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const id = parseId((await params).formId);
  if (!id) return badFormId();
  try {
    const [form, rows] = await Promise.all([
      prisma.rsvpForm.findUnique({ where: { id }, select: formSelect }),
      prisma.rsvpResponse.findMany({ where: { formId: id }, select: responseSelect, orderBy: responseOrder }),
    ]);
    if (!form) return formNotFound();
    return respond({ form: toForm(form, { forOfficer: true }), responses: rows.map(toResponse) });
  } catch (error) { return rsvpFailure(error); }
}
