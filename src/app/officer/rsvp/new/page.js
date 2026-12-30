// W4D5-FE: /officer/rsvp/new, the RSVP form builder for a new form (W4D5 plan
// task: "RSVP form builder (officer)"). Saving sends POST /api/rsvp and opens
// the new form's page.
//
// Security: getEventsWithoutForm() asks the database whether this person is an
// officer right now BEFORE reading anything; the API checks again on save.
// Frontend 4: ?event=<id> picks that event already (the notifications page links here).
import { Suspense } from "react";
import { redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import Container from "@/components/Container";
import LoadingState from "@/components/LoadingState";
import { OfficerDenied } from "@/components/officer/ContentPage";
import RsvpFormBuilder from "@/components/officer/rsvp/RsvpFormBuilder";
import { getEventsWithoutForm } from "@/lib/officer-rsvp";

export const metadata = { title: "New RSVP form", robots: { index: false, follow: false } };

export default function NewRsvpFormPage({ searchParams }) {
  return (
    <Container as="section" spacing="page">
      <BackLink href="/officer/rsvp">All RSVP forms</BackLink>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">New RSVP form</h1>
      <Suspense fallback={<LoadingState label="Loading events…" />}>
        <Builder searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function Builder({ searchParams }) {
  const query = await searchParams;
  const result = await getEventsWithoutForm();
  if (result.status === 401) redirect("/login");
  if (result.status === 403) return <OfficerDenied />;
  // Only an event that can still get a form is picked; anything else is ignored.
  const chosen = result.events.find((event) => String(event.id) === query.event);
  return <RsvpFormBuilder events={result.events} initialEventId={chosen ? String(chosen.id) : ""} />;
}
