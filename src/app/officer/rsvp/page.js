// W4D5-FE: /officer/rsvp, every RSVP form (architecture, "Pages and routes":
// "Create forms, view responses"). Each links to its builder and responses.
//
// Security: getOfficerRsvpForms() asks the database whether this person is an
// officer right now BEFORE reading anything; proxy.js only redirects.
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import Badge from "@/components/Badge";
import BackLink from "@/components/BackLink";
import Button from "@/components/Button";
import Container from "@/components/Container";
import LoadingState from "@/components/LoadingState";
import { OfficerDenied } from "@/components/officer/ContentPage";
import { formatEventDate, formatEventTime } from "@/lib/calendar";
import { getOfficerRsvpForms } from "@/lib/officer-rsvp";

export const metadata = { title: "RSVP forms", robots: { index: false, follow: false } };

export default function RsvpFormsPage({ searchParams }) {
  return (
    <Container as="section" spacing="page">
      <BackLink href="/officer">Officer home</BackLink>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">RSVP forms</h1>
      <Suspense fallback={<LoadingState label="Loading RSVP forms…" />}>
        <Forms searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function Forms({ searchParams }) {
  const result = await getOfficerRsvpForms();
  if (result.status === 401) redirect("/login");
  if (result.status === 403) return <OfficerDenied />;
  const { deleted } = await searchParams;
  return (
    <>
      <p className="mt-4 max-w-prose text-muted">
        Each event can have one RSVP form. Members find open forms on their dashboard.
      </p>
      {/* After a delete the builder sends us here; say so without moving focus. */}
      <p role="status" className="mt-2 text-sm font-medium text-success">{deleted ? "RSVP form deleted." : ""}</p>
      <Button href="/officer/rsvp/new" className="mt-4">New RSVP form</Button>

      {result.forms.length === 0 ? (
        <p className="mt-12 text-muted">No RSVP forms yet. Make the first one for an upcoming event.</p>
      ) : (
        <ul className="mt-12 divide-y divide-line border-y border-line">
          {result.forms.map((form) => (
            <li key={form.id}>
              <Link
                href={`/officer/rsvp/${form.id}`}
                prefetch={false}
                className="-mx-2 flex flex-wrap items-start justify-between gap-3 rounded px-2 py-4 hover:bg-line/40 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="min-w-0 break-words">
                  <span className="block font-medium text-accent underline underline-offset-4">{form.title}</span>
                  <span className="mt-1 block text-sm text-muted">
                    {form.event.title} · {formatEventDate(form.event.startsAt)}, {formatEventTime(form.event.startsAt)}
                    {form.event.project ? ` · ${form.event.project.title}` : ""}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <Badge tone={form.isOpen ? "success" : "neutral"}>{form.isOpen ? "Open" : "Closed"}</Badge>
                  <Badge>{form.responseCount === 1 ? "1 response" : `${form.responseCount} responses`}</Badge>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
