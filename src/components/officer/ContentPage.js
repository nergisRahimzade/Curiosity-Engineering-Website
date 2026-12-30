// W3D5-FE: Shared request-time list and editor for the three planned officer routes.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import Button from "@/components/Button";
import Container from "@/components/Container";
import LoadingState from "@/components/LoadingState";
import JumpLink, { JumpTarget } from "@/components/JumpLink";
import { splitByNow } from "@/lib/events";
import { getOfficerContent } from "@/lib/officer-content";
import { CONTENT_LABELS, CONTENT_ARTICLES } from "@/lib/officer-forms";
import { parseProjectId } from "@/lib/projects";
import { formatEventDate, formatEventTime } from "@/lib/calendar";
import { formatActivityDate } from "@/components/activities/ActivityList";
import ContentForm from "./ContentForm";
import { ArchivedProjects } from "./ProjectVisibility";

// Shown on every officer page to someone who isn't an officer. The message opens
// to show what they can do about it (a teammate's suggestion after W5D5-FE).
// <details> is the browser's own open/close box: it works with the keyboard and
// screen readers without any JavaScript.
// Home shows it too, with sentHome, to members proxy.js sent there. proxy.js
// reads the role saved at login, so a brand-new officer has to log in again.
export function OfficerDenied({ sentHome = false }) {
  return <div className={`max-w-prose ${sentHome ? "" : "mt-8"}`}>
    <details className="group rounded-lg border border-line">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg p-5 hover:bg-line/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight">Officer access required</h2>
          <span className="mt-2 block text-sm font-medium text-accent">How to get access</span>
        </span>
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 8l5 5 5-5" />
        </svg>
      </summary>
      <div className="border-t border-line p-5">
        <p>Your account doesn&apos;t currently have officer access. Here&apos;s what you can do:</p>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li><strong className="font-semibold">If you should be an officer,</strong> contact a club officer and ask them to register you as an officer on this website.</li>
          <li><strong className="font-semibold">If you need something from the officers,</strong> contact one of them and tell them what you need. They can do it for you.</li>
          {sentHome && <li><strong className="font-semibold">If you were just made an officer,</strong> log out and log in again.</li>}
        </ul>
      </div>
    </details>
    <Button href="/dashboard" variant="secondary" className="mt-6">Go to your dashboard</Button>
  </div>;
}

export default function ContentPage({ kind, searchParams }) {
  const title = { projects: "Projects", activities: "Activities", events: "Events" }[kind];
  return <Container as="section" spacing="page">
    <BackLink href="/officer">Officer home</BackLink>
    <h1 className="mt-8 text-3xl font-semibold tracking-tight">{title}</h1>
    <Suspense fallback={<LoadingState label={`Loading ${kind}…`} />}>
      <Content kind={kind} searchParams={searchParams} />
    </Suspense>
  </Container>;
}

async function Content({ kind, searchParams }) {
  const result = await getOfficerContent(kind);
  if (result.status === 401) redirect("/login");
  if (result.status === 403) return <OfficerDenied />;
  const query = await searchParams;
  const editing = query.edit !== undefined;
  const id = typeof query.edit === "string" ? parseProjectId(query.edit) : null;
  const record = editing ? result.records.find((row) => Number(row.id) === id) : undefined;
  const noun = CONTENT_LABELS[kind];
  // Frontend 6: ?archived=5 is where the editor sends the officer after archiving.
  const justArchived = result.archived.find((row) => row.id === query.archived);
  return <>
    <p className="mt-4 max-w-prose text-muted">Choose {CONTENT_ARTICLES[kind]} to edit, or add a new one.</p>
    <div className="mt-8 flex flex-wrap gap-3 border-b border-line pb-8">
      <JumpLink button href={`/officer/${kind}#editor`}>Add {noun}</JumpLink>
      <Button href={kind === "events" ? "/calendar" : `/${kind}`} variant="secondary">View public {kind === "events" ? "calendar" : kind}</Button>
    </div>
    <div className="mt-10 grid gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <section aria-labelledby="records-heading" className="min-w-0">
        <h2 id="records-heading" className="text-xl font-semibold tracking-tight">Saved {kind}</h2>
        {result.records.length === 0 ? <p className="mt-4 text-sm text-muted">No {kind} yet. Add the first {noun} using the form.</p> :
          groupRecords(kind, result.records).map(({ heading, records }) => <div key={heading ?? "all"}>
            {heading && <h3 className="mt-6 text-sm font-semibold">{heading}</h3>}
            <RecordList kind={kind} records={records} openId={id} />
          </div>)}
        {result.archived.length > 0 && <div className="mt-12">
          <JumpTarget id="archived">
            <h2 className="text-xl font-semibold tracking-tight">Archived projects</h2>
            {justArchived && <p className="mt-3 text-sm break-words text-success">{justArchived.title} is archived.</p>}
            <p className="mt-3 text-sm text-muted">Only officers see these. Bring one back to edit it.</p>
            <ArchivedProjects projects={result.archived.map(({ id, title, statusLabel, isPublic }) => ({ id, title, statusLabel, isPublic }))} />
          </JumpTarget>
        </div>}
      </section>
      {/* W5D3-FE: #editor. On phones the form sits below the whole list, so the
          links above jump to it instead of seeming to do nothing. */}
      <JumpTarget id="editor">{editing && !record ? <section>
        <h2 className="text-xl font-semibold tracking-tight">{noun === "activity" ? "Activity" : noun === "project" ? "Project" : "Event"} not found</h2>
        <p className="mt-3 text-muted">This link is invalid, or the {noun} no longer exists or was archived. Choose another item or add a new one.</p>
      </section> : <ContentForm key={`${kind}-${record?.id ?? "new"}`} kind={kind} record={record} projects={result.projects} />}</JumpTarget>
    </div>
  </>;
}

// W6D4-FE: Events used to be one list, oldest first, so an officer had to scroll
// past every old event to reach the next one. Projects and activities already
// come newest first.
function groupRecords(kind, records) {
  if (kind !== "events") return [{ records }];
  const { upcoming, past } = splitByNow(records);
  return [{ heading: "Upcoming", records: upcoming }, { heading: "Past", records: past }].filter((group) => group.records.length > 0);
}

function RecordList({ kind, records, openId }) {
  return <ul className="mt-4 divide-y divide-line border-y border-line">
    {records.map((row) => <li key={row.id}>
      <JumpLink href={`/officer/${kind}?edit=${row.id}#editor`} prefetch={false} aria-current={Number(row.id) === openId ? "true" : undefined} className="-mx-2 block rounded px-2 py-4 break-words hover:bg-line/40 focus-visible:outline-2 focus-visible:outline-accent aria-current:bg-accent/5 aria-current:text-accent">
        <span className="block font-medium">{row.title}</span>
        <span className="mt-1 block text-sm text-muted">
          {kind === "projects" ? `${row.statusLabel} · ${row.isPublic ? "Published" : "Private"}`
            : kind === "events" ? `${formatEventDate(row.startsAt)}, ${formatEventTime(row.startsAt)} · ${row.typeLabel}`
            : formatActivityDate(row.date)}
        </span>
      </JumpLink>
    </li>)}
  </ul>;
}
