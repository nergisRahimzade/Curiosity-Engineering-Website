// W4D5-FE: /officer/rsvp/[formId], one RSVP form: edit it in the builder and
// read every response (architecture, "/officer/rsvp": "Create forms, view responses").
//
// Security: getOfficerRsvpForm() asks the database whether this person is an
// officer right now BEFORE reading anything; every save goes through the
// W4D4-BE API, which checks again.
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import Button from "@/components/Button";
import Container from "@/components/Container";
import { OfficerDenied } from "@/components/officer/ContentPage";
import RsvpFormBuilder from "@/components/officer/rsvp/RsvpFormBuilder";
import RsvpResponses from "@/components/officer/rsvp/RsvpResponses";
import { formatEventDate, formatEventTime } from "@/lib/calendar";
import { getOfficerRsvpForm } from "@/lib/officer-rsvp";
import { parseProjectId } from "@/lib/projects";

export const metadata = { title: "RSVP form", robots: { index: false, follow: false } };

export default function RsvpFormPage({ params, searchParams }) {
  return (
    <Container as="section" spacing="page">
      <BackLink href="/officer/rsvp">All RSVP forms</BackLink>
      <Suspense fallback={<FormSkeleton />}>
        <Form params={params} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function Form({ params, searchParams }) {
  const id = parseProjectId((await params).formId);
  const result = id ? await getOfficerRsvpForm(id) : { status: 404 };
  if (result.status === 401) redirect("/login");
  if (result.status === 403) return <><h1 className="mt-8 text-3xl font-semibold tracking-tight">RSVP form</h1><OfficerDenied /></>;
  if (result.status === 404) return <NotFound />;

  const { form, responses } = result;
  const { created } = await searchParams;
  return (
    <>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight break-words">{form.title}</h1>
      <p className="mt-4 text-muted break-words">
        For {form.event.title}, <time dateTime={form.event.startsAt}>{formatEventDate(form.event.startsAt)}, {formatEventTime(form.event.startsAt)}</time>
        {form.event.project ? ` · ${form.event.project.title}` : ""}
      </p>
      <p className="mt-2 text-sm">
        Members fill it at{" "}
        <Link href={`/rsvp/${form.id}`} prefetch={false} className="font-medium text-accent underline underline-offset-4 hover:text-accent-hover">
          /rsvp/{form.id}
        </Link>
        {form.isOpen ? "." : ". It's closed now, so answers can't be saved or changed."}
      </p>
      {/* The builder sends us here after creating the form. */}
      <p role="status" className="mt-2 text-sm font-medium text-success">{created ? "RSVP form created." : ""}</p>

      <RsvpFormBuilder form={form} />
      <RsvpResponses form={form} responses={responses} />
    </>
  );
}

function NotFound() {
  return (
    <div className="mt-8">
      <h1 className="text-3xl font-semibold tracking-tight">RSVP form not found</h1>
      <p className="mt-4 text-muted">This form doesn&apos;t exist or was deleted.</p>
      <Button href="/officer/rsvp" className="mt-6">See all RSVP forms</Button>
    </div>
  );
}

function FormSkeleton() {
  return (
    <div className="mt-8" aria-busy="true">
      <p role="status" className="sr-only">Loading RSVP form…</p>
      <div className="h-8 w-2/3 animate-pulse motion-reduce:animate-none rounded bg-line/60" />
      <div className="mt-4 h-5 w-1/2 animate-pulse motion-reduce:animate-none rounded bg-line/40" />
      <div className="mt-12 h-64 animate-pulse motion-reduce:animate-none rounded-lg border border-line bg-line/40" />
    </div>
  );
}
