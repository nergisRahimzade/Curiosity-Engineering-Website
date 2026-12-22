// W4D5-FE: /rsvp/[formId], the member RSVP fill page (architecture, "Pages and
// routes": "Fill an RSVP form"). Open form: answer it, or change my answers.
// Closed form: read my answers, nothing to save.
//
// Security: proxy.js only sends visitors to /login. getRsvpToFill() asks the
// database who is logged in BEFORE reading, and loads only my own answer.
// Saving goes through PUT /api/rsvp/[formId]/response, which checks again.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import Button from "@/components/Button";
import Container from "@/components/Container";
import RsvpFillForm from "@/components/rsvp/RsvpFillForm";
import { formatEventDate, formatEventTime } from "@/lib/calendar";
import { getRsvpToFill } from "@/lib/member-rsvp";
import { parseProjectId } from "@/lib/projects";

export const metadata = { title: "RSVP", robots: { index: false, follow: false } };

const when = (moment) => `${formatEventDate(moment)}, ${formatEventTime(moment)}`;

export default function RsvpPage({ params }) {
  return (
    <Container as="section" spacing="page">
      <BackLink href="/dashboard">Dashboard</BackLink>
      <Suspense fallback={<RsvpSkeleton />}>
        <Rsvp params={params} />
      </Suspense>
    </Container>
  );
}

async function Rsvp({ params }) {
  const id = parseProjectId((await params).formId);
  const result = id ? await getRsvpToFill(id) : { status: 404 };
  if (result.status === 401) redirect("/login");
  if (result.status === 404) return <NotFound />;

  const { form, response } = result;
  const { event } = form;
  return (
    <>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight break-words">{form.title}</h1>
      <p className="mt-4 text-muted break-words">
        {event.title} · <time dateTime={event.startsAt}>{when(event.startsAt)}</time>
        {event.location ? ` · ${event.location}` : ""}
      </p>
      {form.closesAt && (
        <p className="mt-2 text-sm text-muted">
          {form.isOpen ? "Closes" : "Closed"} <time dateTime={form.closesAt}>{when(form.closesAt)}</time>.
        </p>
      )}

      {form.isOpen ? <RsvpFillForm form={form} response={response} /> : <ClosedForm form={form} response={response} />}
    </>
  );
}

// A closed form can't be saved (the API answers 409), so show my answers as text.
function ClosedForm({ form, response }) {
  return (
    <section aria-labelledby="closed-heading" className="mt-10 max-w-2xl">
      <h2 id="closed-heading" className="text-xl font-semibold tracking-tight">This form is closed</h2>
      {response ? (
        <>
          <p className="mt-2 text-muted">These are the answers you sent. Ask an officer if something needs to change.</p>
          <dl className="mt-6 divide-y divide-line border-y border-line">
            {form.questions.map((question, index) => (
              <div key={index} className="py-4">
                <dt className="text-sm font-medium break-words">{question.label}</dt>
                <dd className="mt-1 break-words whitespace-pre-line">{response.answers[index] ?? <span className="text-muted">No answer</span>}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="mt-2 text-muted">You didn&apos;t answer before it closed. Ask an officer if you still want to come.</p>
      )}
    </section>
  );
}

function NotFound() {
  return (
    <div className="mt-8">
      <h1 className="text-3xl font-semibold tracking-tight">RSVP form not found</h1>
      <p className="mt-4 text-muted">This form doesn&apos;t exist or was deleted. Check the link, or find open forms on your dashboard.</p>
      <Button href="/dashboard" className="mt-6">Go to your dashboard</Button>
    </div>
  );
}

function RsvpSkeleton() {
  return (
    <div className="mt-8" aria-busy="true">
      <p role="status" className="sr-only">Loading RSVP form…</p>
      <div className="h-8 w-2/3 animate-pulse motion-reduce:animate-none rounded bg-line/60" />
      <div className="mt-4 h-5 w-1/2 animate-pulse motion-reduce:animate-none rounded bg-line/40" />
      <div className="mt-10 h-64 max-w-2xl animate-pulse motion-reduce:animate-none rounded-lg border border-line bg-line/40" />
    </div>
  );
}
