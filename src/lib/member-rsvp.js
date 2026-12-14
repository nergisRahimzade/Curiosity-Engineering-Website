// W4D5-FE: The data behind /rsvp/[formId], the member RSVP fill page. SERVER ONLY (Prisma).
//
// Asks the database who is logged in (requireUser) BEFORE reading the form,
// then loads only that person's own answer, never anyone else's. Saving goes
// through PUT /api/rsvp/[formId]/response, which checks everything again.
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/permissions";
import { formSelect, getMyResponse, toForm } from "@/lib/rsvp";

// { status: 401 | 404 } or { form, response } (response is null before answering).
export async function getRsvpToFill(id) {
  const auth = await requireUser();
  if (auth.response) {
    if (auth.response.status === 401) return { status: 401 };
    throw new Error("Login check failed");
  }
  const [row, response] = await Promise.all([
    prisma.rsvpForm.findUnique({ where: { id }, select: formSelect }),
    getMyResponse(id, auth.user.id),
  ]);
  if (!row) return { status: 404 };
  return { form: toForm(row), response };
}
