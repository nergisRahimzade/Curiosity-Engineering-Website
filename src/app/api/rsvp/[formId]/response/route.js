// W4D5-BE: My own answer to one RSVP form: read it, or save it (create or
// change). One response per user per form (unique form_id + user_id), so
// saving again replaces my answers instead of adding a second response.
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/permissions";
import { parseProjectId as parseId } from "@/lib/projects";
import { readBody } from "@/lib/project-api";
import {
  responseBodySchema, answersSchemaFor, readQuestions, isOpen, responseSelect, toResponse, getMyResponse,
  respond, badFormId, formNotFound, conflict, invalidResponse, rsvpFailure, lockForm, FORM_CLOSED,
} from "@/lib/rsvp";

async function readId(params) {
  return parseId((await params).formId);
}

// GET /api/rsvp/[formId]/response → 200 { response }, or { response: null }
// when I haven't answered yet. 404 when the form doesn't exist.
export async function GET(request, { params }) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const id = await readId(params);
  if (!id) return badFormId();
  try {
    const form = await prisma.rsvpForm.findUnique({ where: { id }, select: { id: true } });
    if (!form) return formNotFound();
    return respond({ response: await getMyResponse(id, auth.user.id) });
  } catch (error) { return rsvpFailure(error); }
}

// PUT /api/rsvp/[formId]/response: { answers: [...] } → 201 { response } the
// first time, 200 { response } when changing it. Only while the form is open (409).
export async function PUT(request, { params }) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const id = await readId(params);
  if (!id) return badFormId();
  // Step 1: the shape of the body, before touching the database.
  const body = await readBody(request, responseBodySchema, invalidResponse);
  if (body.response) return body.response;

  try {
    return await prisma.$transaction(async (tx) => {
      // Lock the form (W4D4-BE's lockForm), so an officer can't change the
      // questions or the closing time between our check and our save.
      const locked = await lockForm(tx, id);
      if (locked.response) return locked.response;
      const form = await tx.rsvpForm.findUnique({ where: { id }, select: { questions: true, closesAt: true } });
      if (!isOpen(form.closesAt)) return conflict(FORM_CLOSED);

      // Step 2: the answers against this form's own questions.
      const checked = answersSchemaFor(readQuestions(form.questions)).safeParse(body.data);
      if (!checked.success) return invalidResponse(checked.error.issues);

      const key = { formId_userId: { formId: id, userId: auth.user.id } };
      const existing = await tx.rsvpResponse.findUnique({ where: key, select: { id: true } });
      const answers = checked.data.answers;
      const row = await tx.rsvpResponse.upsert({
        where: key,
        create: { formId: id, userId: auth.user.id, answers },
        update: { answers },
        select: responseSelect,
      });
      return respond({ response: toResponse(row) }, existing ? 200 : 201);
    });
  } catch (error) { return rsvpFailure(error); }
}
