// W3D5-FE: Officer home links to the three content editors; current role checked.
// W4D1-FE: adds the task assignment page.
// W4D4-FE: adds the expense log and term budget.
// W4D5-FE: adds RSVP forms.
// W6D4-FE: adds the stats. Frontend 5: real numbers (src/lib/officer-stats.js).
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Button from "@/components/Button";
import Container from "@/components/Container";
import LoadingState from "@/components/LoadingState";
import { OfficerDenied } from "@/components/officer/ContentPage";
import { getOfficerContent } from "@/lib/officer-content";
import { getOfficerStats } from "@/lib/officer-stats";

export const metadata = {
  title: "Officer home",
  robots: { index: false, follow: false },
};

export default function OfficerPage() {
  return <Container as="section" spacing="page">
    <h1 className="text-3xl font-semibold tracking-tight">Officer home</h1>
    <Suspense fallback={<LoadingState label="Checking officer access…" />}>
      <OfficerHome />
    </Suspense>
  </Container>;
}

async function OfficerHome() {
  const result = await getOfficerContent();
  if (result.status === 401) redirect("/login");
  if (result.status === 403) return <OfficerDenied />;
  return <>
    <p className="mt-4 max-w-prose text-muted">Manage the club&apos;s projects, activities, calendar, tasks, meetings, expenses, RSVP forms, members and notifications.</p>
    <Stats result={await getOfficerStats()} />
    <ul className="mt-10 divide-y divide-line border-y border-line">
      {[
        ["projects", "Projects", "Add projects and update their summary, status, dates and photo."],
        ["activities", "Activities", "Share past club activities, dates and photos."],
        ["events", "Events", "Add calendar events and update their Pacific times, location and linked project."],
        // W4D1-FE: task assignment.
        ["tasks", "Tasks", "Add tasks to a project and assign them to people on it."],
        // W4D3-FE: meeting notes and attendance.
        ["meetings", "Meetings", "Mark who came to each meeting, and keep notes for project meetings."],
        ["expenses", "Expenses", "Log spending and receipts, and check the term's remaining budget."],
        // W4D5-FE: RSVP form builder and responses.
        ["rsvp", "RSVP forms", "Ask members who is coming to an event, and read their answers.", "Manage RSVP forms"],
        // W5D1-FE: member list, club roles and project leads.
        ["members", "Members", "See who has an account, change club roles and set project leads."],
        // W5D2-FE: upcoming reminders and manual send (real sends since PR 61, through src/lib/email.js).
        ["notifications", "Notifications", "See which event reminders are coming up, and send one yourself."],
      ].map(([path, title, description, action]) => <li key={path} className="flex flex-wrap items-center justify-between gap-4 py-5 sm:py-7">
        <div className="max-w-prose"><h2 className="text-xl font-semibold tracking-tight">{title}</h2><p className="mt-2 text-sm text-muted">{description}</p></div>
        <Button href={`/officer/${path}`} variant="secondary">{action ?? `Manage ${path}`}</Button>
      </li>)}
    </ul>
  </>;
}

// Frontend 5: the numbers are read from the database on every visit.
// result is null if officer access ended between the two checks: show nothing.
function Stats({ result }) {
  if (!result) return null;
  return <section aria-labelledby="stats-heading" className="mt-10">
    <h2 id="stats-heading" className="text-xl font-semibold tracking-tight">At a glance</h2>
    <dl className="mt-6 grid grid-cols-2 gap-6 border-t border-line pt-6 sm:grid-cols-4">
      {result.stats.map(({ label, value, note, danger }) => <div key={label}>
        <dt className="text-sm text-muted">{label}</dt>
        <dd className={`mt-2 text-2xl font-semibold tabular-nums ${danger ? "text-danger" : ""}`}>
          {value}
          {/* Spelled out, not only red, so it doesn't rely on colour. */}
          {note && <span className={`mt-1 block text-sm font-normal ${danger ? "text-danger" : "text-muted"}`}>{note}</span>}
        </dd>
      </div>)}
    </dl>
  </section>;
}
