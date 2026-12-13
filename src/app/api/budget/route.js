// W4D3-BE: Budget totals for every term (officers only).
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { getAllTerms, respond, expenseFailure } from "@/lib/expenses";

// GET /api/budget → 200 { terms: [{ term, budgetCents, spentCents, remainingCents }] },
// newest term first. Every term with a budget or with spending is listed;
// budgetCents and remainingCents are null when no budget was set.
export async function GET() {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  try {
    return respond({ terms: await getAllTerms(prisma) });
  } catch (error) { return expenseFailure(error); }
}
