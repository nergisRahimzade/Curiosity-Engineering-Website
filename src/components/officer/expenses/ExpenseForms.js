// W4D4-FE: Expense and term-budget forms, saving through the existing APIs.
"use client";

import { useRouter } from "next/navigation";
import { focusFormAfterChange } from "@/components/JumpLink";
import FormField from "@/components/FormField";
import { FormProblem, SaveBar, useSaveForm } from "@/components/projects/SaveForm";
import { budgetSchema, createExpenseSchema, termLabel, termOf } from "@/lib/expense-validation";
import { EXPENSE_FIELDS, EXPENSE_LABELS, checkBudget, checkExpense, expenseBody, expenseValues, moneyInput, parseMoney } from "@/lib/expense-forms";
import ReceiptUpload from "./ReceiptUpload";

// A dropped reply may follow a successful write. Never claim money wasn't saved.
function SaveProblem({ form }) {
  const messages = {
    error: "The save couldn't be confirmed. Your entries are still here. Reload to check the saved record before trying again.",
    denied: "You no longer have officer access. Your entries are still here; ask an officer for help.",
    session: "Your login has expired. Your entries are still here. Log in again before saving.",
    missing: "This record is no longer available. Copy any entries you need before leaving.",
  };
  // A 400 explicitly rejects the input: keep its server message. A dropped
  // reply, malformed success or 500 still cannot confirm whether money saved.
  const problem = form.problem ? {
    ...form.problem,
    text: form.problem.status === 400 ? form.problem.text : messages[form.problem.kind] ?? form.problem.text,
  } : null;
  return <FormProblem problem={problem} problemRef={form.problemRef} />;
}

function field(form, name) {
  return { name, value: form.values[name], onChange: form.update, ref: form.fieldRef(name), error: form.errors[name], readOnly: form.saving };
}

export default function ExpenseForm({ expense, projects, today, term, withArchived }) {
  const router = useRouter();
  const isNew = !expense;
  const form = useSaveForm({
    fields: isNew ? EXPENSE_FIELDS.filter((name) => name !== "archived") : EXPENSE_FIELDS,
    labels: EXPENSE_LABELS, initial: expenseValues(expense, today),
    url: isNew ? "/api/expenses" : `/api/expenses/${expense.id}`,
    method: isNew ? "POST" : "PATCH", isNew, noun: "expense",
    toBody: expenseBody,
    check: (values, body, refs) => checkExpense(values, body, refs, isNew),
    readSaved: (data) => {
      const row = data?.expense;
      if (!Number.isInteger(row?.id) || row.id < 1 || (!isNew && row.id !== expense.id) || typeof row.archived !== "boolean") return null;
      const checked = createExpenseSchema.safeParse({
        date: row.date, amountCents: row.amountCents, category: row.category,
        description: row.description, projectId: row.project?.id ?? null,
      });
      return checked.success ? expenseValues(row) : null;
    },
    savedText: "Expense saved.",
    afterSave: ({ expense: row }) => {
      // Follow date changes into their term, and keep an archived edit visible.
      if (!isNew && row.term === term && (!row.archived || withArchived)) return false;
      const editor = `/officer/expenses?term=${termOf(row.date)}${row.archived ? "&archived=1" : ""}&edit=${row.id}#expense-editor`;
      focusFormAfterChange(editor);
      router.replace(editor);
      return true;
    },
  });
  const oldProject = expense?.project && !projects.some((project) => project.id === expense.project.id);
  return <section aria-labelledby="expense-editor-heading" className="min-w-0">
    <h2 id="expense-editor-heading" className="text-xl font-semibold tracking-tight">{isNew ? "Add expense" : "Edit expense"}</h2>
    <p className="mt-3 text-sm text-muted">Enter dollars, for example 12.50. The expense date determines its term: Jan–May is spring, Jun–Jul is summer, Aug–Dec is fall.</p>
    <form method="post" noValidate onSubmit={form.handleSubmit} aria-label={isNew ? "Add expense" : "Edit expense"} className="mt-6 space-y-5">
      <SaveProblem form={form} />
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Date" type="date" required {...field(form, "date")} />
        <FormField label="Amount (USD)" inputMode="decimal" required {...field(form, "amountCents")} />
      </div>
      <FormField label="Category" required hint="For example: Materials, Travel or Food." {...field(form, "category")} />
      <FormField label="Description" as="textarea" rows={3} required {...field(form, "description")} />
      <FormField label="Project" as="select" hint="Optional. Leave as Whole club for shared spending." {...field(form, "projectId")} disabled={form.saving}>
        <option value="">Whole club</option>
        {oldProject && <option value={expense.project.id}>{expense.project.title} (archived; existing link)</option>}
        {projects.map((project) => <option key={project.id} value={project.id}>{project.title}{project.isPublic ? "" : " (private)"}</option>)}
      </FormField>
      {!isNew && <FormField label="Record status" as="select" hint="Archived expenses stay in the log's history but do not count toward budget totals. Choose Active to restore one." {...field(form, "archived")} disabled={form.saving}>
        <option value="false">Active</option><option value="true">Archived</option>
      </FormField>}
      <SaveBar label={isNew ? "Log expense" : "Save expense"} saving={form.saving} notice={form.notice} />
    </form>
    <section aria-labelledby="receipt-heading" className="mt-8 border-t border-line pt-6">
      <h3 id="receipt-heading" className="text-lg font-semibold tracking-tight">Receipt</h3>
      {expense ? <ReceiptUpload expenseId={expense.id} currentUrl={expense.receiptUrl} /> : <p className="mt-3 text-sm text-muted">Log the expense first, then upload its receipt here.</p>}
    </section>
  </section>;
}

export function BudgetForm({ summary }) {
  const form = useSaveForm({
    fields: ["totalCents"], labels: { totalCents: "Budget" },
    initial: { totalCents: moneyInput(summary.budgetCents) },
    url: `/api/budget/${summary.term}`, method: "PUT", isNew: summary.budgetCents === null, noun: "budget",
    toBody: (values) => ({ totalCents: parseMoney(values.totalCents) }), check: checkBudget,
    readSaved: (data) => data?.term === summary.term && budgetSchema.safeParse({ totalCents: data.budgetCents }).success
      ? { totalCents: moneyInput(data.budgetCents) } : null,
    savedText: "Budget saved.",
  });
  return <section aria-labelledby="budget-editor-heading" className="mt-8 border-t border-line pt-6">
    <h3 id="budget-editor-heading" className="text-lg font-semibold tracking-tight">Set budget for {termLabel(summary.term)}</h3>
    <form method="post" noValidate onSubmit={form.handleSubmit} aria-label="Set term budget" className="mt-4 max-w-sm space-y-4">
      <SaveProblem form={form} />
      <FormField label="Budget (USD)" inputMode="decimal" required hint="Zero is a budget of $0.00; it is different from no budget set." {...field(form, "totalCents")} />
      <SaveBar label="Save budget" saving={form.saving} notice={form.notice} />
    </form>
  </section>;
}
