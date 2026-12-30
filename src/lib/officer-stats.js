// W6D4-FE: The numbers at the top of officer home (plan: "quick links and stats").
// Frontend 5: real numbers from the database, replacing the sample ones.
// SERVER ONLY (Prisma).
//
// Each number counts the same thing as the page it summarises, so they agree:
//   Members         every account, like /officer/members
//   Upcoming events events that haven't ended (a running one counts), like splitByNow() in events.js
//   Open tasks      tasks not marked done, on projects that aren't archived, like /officer/tasks
//   Budget left     this term's budget minus its spending, from getTermSummary(), like /officer/expenses
import { prisma } from "@/lib/db";
import { getTermSummary } from "@/lib/expenses";
import { pacificToday } from "@/lib/expense-forms";
import { formatCents, termLabel, termOf } from "@/lib/expense-validation";
import { requireOfficer } from "@/lib/permissions";

// Returns { stats: [{ label, value, note?, danger? }] }, or null when the
// person isn't an officer right now. The page checks first too, but budget
// figures are private, so this asks the database again rather than trust
// every future caller to.
export async function getOfficerStats() {
  const auth = await requireOfficer();
  if (auth.response) return null;

  const now = new Date();
  const term = termOf(pacificToday(now));
  const [members, upcomingEvents, openTasks, budget] = await Promise.all([
    prisma.user.count(),
    prisma.event.count({ where: { endsAt: { gte: now } } }),
    prisma.task.count({ where: { status: { not: "done" }, project: { archived: false } } }),
    getTermSummary(prisma, term),
  ]);

  return {
    stats: [
      { label: "Members", value: String(members) },
      { label: "Upcoming events", value: String(upcomingEvents) },
      { label: "Open tasks", value: String(openTasks) },
      budgetStat(budget),
    ],
  };
}

// "Budget left" for the current term. remainingCents is null when no budget
// is set yet, and negative when the club has spent more than its budget.
function budgetStat({ term, remainingCents }) {
  const stat = { label: `Budget left, ${termLabel(term)}` };
  if (remainingCents === null) return { ...stat, value: "Not set", note: "Set it on the Expenses page." };
  if (remainingCents < 0) return { ...stat, value: formatCents(remainingCents), note: "Over budget", danger: true };
  return { ...stat, value: formatCents(remainingCents) };
}
