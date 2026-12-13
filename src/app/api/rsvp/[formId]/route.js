// W4D4-BE: One RSVP form: anyone logged in reads it (to fill it on /rsvp/[formId]);
// officers edit and delete it.
import { prisma } from "@/lib/db";
import { requireOfficer, requireUser } from "@/lib/permissions";
import { parseProjectId as parseId } from "@/lib/projects";
import { readBody } from "@/lib/project-api";
import {
  updateFormSchema, formSelect, toForm, toFormData, respond, invalidForm, badFormId, formNotFound, conflict,
  rsvpFailure, recheckOfficer, lockForm,
} from "@/lib/rsvp";

async function readId(params) {
  return parseId((await params).formId);
}

// GET /api/rsvp/[formId] → 200 { form }. Officers also get responseCount.
// Closed forms are still returned (isOpen: false), so the page can say "closed".
export async function GET(request, { params }) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const id = await readId(params);
  if (!id) return badFormId();
  try {
    const row = await prisma.rsvpForm.findUnique({ where: { id }, select: formSelect });
    if (!row) return formNotFound();
    return respond({ form: toForm(row, { forOfficer: auth.user.role === "officer" }) });
  } catch (error) { return rsvpFailure(error); }
}

// PATCH /api/rsvp/[formId]: { title?, questions?, closesAt? } → 200 { form }.
// Questions are locked once anyone has answered: answers are saved in question
// order, so changing the questions would mix up everyone's answers (409).
// The title and closing time can always change (e.g. to reopen a form).
export async function PATCH(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const id = await readId(params);
  if (!id) return badFormId();
  const body = await readBody(request, updateFormSchema, invalidForm);
  if (body.response) return body.response;

  try {
    return await prisma.$transaction(async (tx) => {
      const locked = await lockForm(tx, id);
      if (locked.response) return locked.response;
      const problem = await recheckOfficer(tx, auth.user.id);
      if (problem) return problem;
      if ("questions" in body.data && locked.form.responseCount > 0) {
        return conflict("People have already answered this form, so its questions can't change. You can still change the title and closing time.");
      }
      const row = await tx.rsvpForm.update({ where: { id }, data: toFormData(body.data), select: formSelect });
      return respond({ form: toForm(row, { forOfficer: true }) });
    });
  } catch (error) { return rsvpFailure(error); }
}

// DELETE /api/rsvp/[formId] → 204. Only while nobody has answered: responses
// are club records (the database refuses too: onDelete Restrict). To stop new
// answers, set closesAt instead.
export async function DELETE(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const id = await readId(params);
  if (!id) return badFormId();

  try {
    return await prisma.$transaction(async (tx) => {
      const locked = await lockForm(tx, id);
      if (locked.response) return locked.response;
      const problem = await recheckOfficer(tx, auth.user.id);
      if (problem) return problem;
      if (locked.form.responseCount > 0) return conflict("People have already answered this form, so it can't be deleted. Close it instead.");
      await tx.rsvpForm.delete({ where: { id } });
      return new Response(null, { status: 204 });
    });
  } catch (error) {
    if (error?.code === "P2025") return formNotFound();
    return rsvpFailure(error);
  }
}
