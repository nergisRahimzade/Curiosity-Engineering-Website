// W4D4-FE: Officer expense log and term budget. Private reads stream after auth.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Badge from "@/components/Badge";
import BackLink from "@/components/BackLink";
import Button from "@/components/Button";
import Container from "@/components/Container";
import LoadingState from "@/components/LoadingState";
import FormField from "@/components/FormField";
import JumpLink, { JumpTarget } from "@/components/JumpLink";
import Table from "@/components/Table";
import { OfficerDenied } from "@/components/officer/ContentPage";
import ExpenseForm, { BudgetForm } from "@/components/officer/expenses/ExpenseForms";
import { formatCents, termLabel } from "@/lib/expense-validation";
import { getOfficerExpenses } from "@/lib/officer-expenses";
// Expense IDs use the same positive PostgreSQL integer rule as project IDs.
import { parseProjectId as parseId } from "@/lib/projects";

export const metadata = { title: "Expense log", robots: { index: false, follow: false } };

export default function ExpensesPage({ searchParams }) {
  return <Container as="section" spacing="page">
    <BackLink href="/officer">Officer home</BackLink>
    <h1 className="mt-8 text-3xl font-semibold tracking-tight">Expense log</h1>
    <Suspense fallback={<LoadingState label="Loading expenses and budget…" />}>
      <ExpenseContent searchParams={searchParams} />
    </Suspense>
  </Container>;
}

async function ExpenseContent({ searchParams }) {
  const query = await searchParams;
  const result = await getOfficerExpenses(query);
  if (result.status === 401) redirect("/login");
  if (result.status === 403) return <OfficerDenied />;
  if (result.status === 400) return <div className="mt-8">
    <h2 className="text-xl font-semibold tracking-tight">Invalid expense filter</h2>
    <p className="mt-3 text-muted">Choose one term such as 2027-spring. The archived filter must be 0 or 1.</p>
    <Button href="/officer/expenses" variant="secondary" className="mt-5">Show current term</Button>
  </div>;
  const { term, withArchived, summary, expenses, projects, terms, today } = result;
  const base = `/officer/expenses?term=${term}${withArchived ? "&archived=1" : ""}`;
  const editing = query.edit !== undefined;
  const editId = typeof query.edit === "string" ? parseId(query.edit) : null;
  const expense = expenses.find((row) => row.id === editId);
  const termChoices = [...new Set([term, ...terms.map((row) => row.term)])];
  return <>
    <p className="mt-4 max-w-prose text-muted">Track club spending and receipts. Budgets and totals use active expenses only; archived records remain available in the log.</p>
    {/* A plain GET keeps the report's term and archive filter in its bookmarkable URL. */}
    <form method="get" action="/officer/expenses" aria-label="Filter expense log" className="mt-8 flex flex-wrap items-start gap-4 border-b border-line pb-8">
      <FormField label="Term" name="term" defaultValue={term} list="expense-terms" required hint="Year and season, for example 2027-spring." className="w-full sm:w-64" />
      <datalist id="expense-terms">{termChoices.map((value) => <option key={value} value={value}>{termLabel(value)}</option>)}</datalist>
      <FormField label="Records" name="archived" as="select" defaultValue={withArchived ? "1" : "0"} className="w-full sm:w-56">
        <option value="0">Active expenses</option><option value="1">Active and archived</option>
      </FormField>
      <Button type="submit" className="sm:mt-6">Show expenses</Button>
    </form>
    <section aria-labelledby="budget-heading" className="mt-10">
      <h2 id="budget-heading" className="text-xl font-semibold tracking-tight">{termLabel(term)} budget</h2>
      <dl className="mt-6 grid gap-6 border-y border-line py-6 sm:grid-cols-3">
        <div><dt className="text-sm text-muted">Budget</dt><dd className="mt-2 text-2xl font-semibold tabular-nums">{summary.budgetCents === null ? "Not set" : formatCents(summary.budgetCents)}</dd></div>
        <div><dt className="text-sm text-muted">Spent</dt><dd className="mt-2 text-2xl font-semibold tabular-nums">{formatCents(summary.spentCents)}</dd></div>
        <div><dt className="text-sm text-muted">Remaining</dt><dd className={`mt-2 text-2xl font-semibold tabular-nums ${summary.remainingCents < 0 ? "text-danger" : ""}`}>{summary.remainingCents === null ? "Set a budget first" : formatCents(summary.remainingCents)}
          {summary.remainingCents < 0 && <span className="mt-2 block text-sm font-normal text-danger">Over budget</span>}
        </dd>
        </div>
      </dl>
      <details className="mt-2">
        <summary className="w-fit cursor-pointer rounded py-3 text-sm font-medium text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-accent">Set or change term budget</summary>
        <BudgetForm key={term} summary={summary} />
      </details>
    </section>
    <div className="mt-12 grid items-start gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="min-w-0">
        <section aria-labelledby="expenses-heading">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <h2 id="expenses-heading" className="text-xl font-semibold tracking-tight">Logged expenses</h2>
            <JumpLink button href={`${base}#expense-editor`} variant="secondary">Add expense</JumpLink>
          </div>
          <Table caption={`Expenses for ${termLabel(term)}${withArchived ? ", including archived" : ""}`} rows={expenses} rowHeader="description" empty="No expenses in this term. Log one using the form."
            columns={[
              { key: "date", header: "Date", render: (row) => <time dateTime={row.date} className="whitespace-nowrap">{formatDate(row.date)}</time> },
              { key: "description", header: "Expense", render: (row) => <div className="break-words sm:w-52">
                <JumpLink href={`${base}&edit=${row.id}#expense-editor`} prefetch={false} aria-current={row.id === editId ? "true" : undefined} aria-label={`Edit expense: ${row.description}`} className="inline-block py-1 text-accent underline underline-offset-4 hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">{row.description}</JumpLink>
                <p className="mt-1 font-normal text-muted">{row.category}</p>
                <p className="mt-1 font-normal text-muted">{row.project?.title ?? "Whole club"}</p>
                <p className="mt-1 font-normal text-muted">Recorded by {row.recordedBy.name}</p>
                {row.receiptUrl && <Button href={row.receiptUrl} prefetch={false} target="_blank" variant="ghost" size="sm" className="-ml-3 mt-1" aria-label={`Receipt for ${row.description} (opens in new tab)`}>Receipt</Button>}
              </div> },
              { key: "amountCents", header: "Amount", align: "right", render: (row) => formatCents(row.amountCents) },
              { key: "archived", header: "Status", render: (row) => <Badge tone={row.archived ? "neutral" : "accent"}>{row.archived ? "Archived" : "Active"}</Badge> },
            ]} />
        </section>
        <section aria-labelledby="project-spending-heading" className="mt-10">
          <h2 id="project-spending-heading" className="mb-4 text-xl font-semibold tracking-tight">Spending by project</h2>
          <Table caption={`Active spending for ${termLabel(term)}`} hideCaption rowHeader="project" rows={summary.byProject.map((row) => ({ ...row, id: row.project?.id ?? "club" }))} empty="No active spending in this term."
            columns={[
              { key: "project", header: "Project", render: (row) => <span className="break-words">{row.project?.title ?? "Whole club"}</span> },
              { key: "spentCents", header: "Spent", align: "right", render: (row) => formatCents(row.spentCents) },
            ]} />
        </section>
      </div>
      <JumpTarget id="expense-editor">{editing && !expense ? <section>
        <h2 className="text-xl font-semibold tracking-tight">Expense unavailable</h2>
        <p className="mt-3 text-muted">This expense is not in the selected log. It may belong to another term or be archived. Choose its term and include archived records to find it.</p>
      </section> : <ExpenseForm key={`${expense?.id ?? "new"}-${term}-${withArchived}`} expense={expense} projects={projects} today={today} term={term} withArchived={withArchived} />}</JumpTarget>
    </div>
  </>;
}

function formatDate(value) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
