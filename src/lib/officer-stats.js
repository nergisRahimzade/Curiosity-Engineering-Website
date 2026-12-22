// W6D4-FE: The numbers at the top of officer home (plan: "quick links and stats").
//
// SAMPLE NUMBERS. Nergis asked for made-up ones for now. To switch to real data:
//   1. count these with Prisma here (officer-expenses.js already works out the budget),
//   2. set isSample to false, which removes the "Sample numbers" label.
// The page only calls this after it has checked that the person is an officer.
import { formatCents } from "@/lib/expense-validation";

export async function getOfficerStats() {
  return {
    isSample: true,
    stats: [
      { label: "Members", value: "24" },
      { label: "Upcoming events", value: "5" },
      { label: "Open tasks", value: "8" },
      { label: "Budget left", value: formatCents(32000) }, // cents, like the database
    ],
  };
}
