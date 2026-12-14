// W4D5-FE: /officer/rsvp/new, the RSVP form builder for a new form (W4D5 plan
// task: "RSVP form builder (officer)"). Saving sends POST /api/rsvp and opens
// the new form's page.
//
// Security: getEventsWithoutForm() asks the database whether this person is an
// officer right now BEFORE reading anything; the API checks again on save.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Button from "@/components/Button";
import Container from "@/components/Container";
import { OfficerDenied } from "@/components/officer/ContentPage";
import RsvpFormBuilder from "@/components/officer/rsvp/RsvpFormBuilder";
import { getEventsWithoutForm } from "@/lib/officer-rsvp";

export const metadata = { title: "New RSVP form", robots: { index: false, follow: false } };

export default function NewRsvpFormPage() {
  return (
    <Container as="section" className="py-16">
      <Button href="/officer/rsvp" variant="ghost" size="sm" className="-ml-3">
        <span aria-hidden="true">←</span> All RSVP forms
      </Button>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">New RSVP form</h1>
      <Suspense fallback={<p role="status" className="mt-8 text-muted">Loading events…</p>}>
        <Builder />
      </Suspense>
    </Container>
  );
}

async function Builder() {
  const result = await getEventsWithoutForm();
  if (result.status === 401) redirect("/login");
  if (result.status === 403) return <OfficerDenied />;
  return <RsvpFormBuilder events={result.events} />;
}
