// W4D4-FE: Browser-safe dollar inputs and validation for expense/budget forms.
import { budgetSchema, createExpenseSchema, updateExpenseSchema, MAX_EXPENSE_CENTS, formatCents } from "@/lib/expense-validation";
import { issuesToFieldErrors } from "@/lib/form-errors";

export const EXPENSE_LABELS = { date: "Date", amountCents: "Amount", category: "Category", description: "Description", projectId: "Project", archived: "Record status" };
export const EXPENSE_FIELDS = Object.keys(EXPENSE_LABELS);

// Split dollars and cents as text: multiplying a decimal float can lose a cent.
export function parseMoney(value) {
  const text = value.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return null;
  const [dollars, fraction = ""] = text.split(".");
  const cents = Number(dollars) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}

export function moneyInput(cents) {
  return cents == null ? "" : `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

export function pacificToday(now = new Date()) {
  return now.toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
}

export function expenseValues(row, today = "") {
  return {
    date: row?.date ?? today, amountCents: moneyInput(row?.amountCents),
    category: row?.category ?? "", description: row?.description ?? "",
    projectId: row?.project ? String(row.project.id) : "", archived: String(row?.archived ?? false),
  };
}

export function expenseBody(values, changed) {
  return Object.fromEntries(changed.map((field) => [field,
    field === "amountCents" ? parseMoney(values[field]) :
      field === "projectId" ? (values[field] ? Number(values[field]) : null) :
        field === "archived" ? values[field] === "true" : values[field],
  ]));
}

function moneyError(text, maximum, label, zeroAllowed) {
  const cents = parseMoney(text);
  if (text.trim() === "") return `${label} is required.`;
  if (cents === null) return "Use dollars with up to two decimal places, for example 12.50.";
  if (!zeroAllowed && cents === 0) return "The amount must be more than $0.00.";
  if (cents > maximum) return `${label} can be at most ${formatCents(maximum)}.`;
  return null;
}

export function checkExpense(values, body, refs = {}, isNew = false) {
  const schema = isNew ? createExpenseSchema : updateExpenseSchema;
  const errors = issuesToFieldErrors(schema.safeParse(body).error?.issues ?? [], EXPENSE_LABELS);
  if ("amountCents" in body) {
    const error = moneyError(values.amountCents, MAX_EXPENSE_CENTS, "Amount", false);
    if (error) errors.amountCents = error;
  }
  if (refs.date?.validity?.badInput) errors.date = "Finish typing the date.";
  return errors;
}

export function checkBudget(values, body) {
  const errors = issuesToFieldErrors(budgetSchema.safeParse(body).error?.issues ?? [], { totalCents: "Budget" });
  const error = moneyError(values.totalCents, MAX_EXPENSE_CENTS * 10, "Budget", true);
  if (error) errors.totalCents = error;
  return errors;
}
