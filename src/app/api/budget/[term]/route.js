// W4D3-BE: One term's budget (officers only): totals per project, and setting the budget.
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { readBody } from "@/lib/project-api";
import {
  budgetSchema, termSchema, getTermSummary, respond, invalidBudget, expenseFailure, recheckOfficer,
} from "@/lib/expenses";

function readTerm(value) {
  return termSchema.safeParse(value).success ? value : null;
}
const badTerm = () => invalidBudget([{ path: ["term"], message: "Use a term like 2027-spring." }]);

// GET /api/budget/2027-spring → 200 { term, budgetCents, spentCents, remainingCents,
// byProject: [{ project: { id, title } | null, spentCents }] }. project null = whole club.
export async function GET(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const term = readTerm((await params).term);
  if (!term) return badTerm();
  try {
    return respond(await getTermSummary(prisma, term));
  } catch (error) { return expenseFailure(error); }
}

// PUT /api/budget/2027-spring: { totalCents } → 200 with the term's summary.
// Creates the term's budget, or replaces it (one budget per term: unique key).
export async function PUT(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const term = readTerm((await params).term);
  if (!term) return badTerm();
  const body = await readBody(request, budgetSchema, invalidBudget);
  if (body.response) return body.response;

  try {
    return await prisma.$transaction(async (tx) => {
      const problem = await recheckOfficer(tx, auth.user.id);
      if (problem) return problem;
      await tx.budget.upsert({ where: { term }, create: { term, totalCents: body.data.totalCents }, update: { totalCents: body.data.totalCents } });
      return respond(await getTermSummary(tx, term));
    });
  } catch (error) { return expenseFailure(error); }
}
