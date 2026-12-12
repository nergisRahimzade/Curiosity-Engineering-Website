"use client";
// W3D4-FE: A failed event read is an error, never an empty calendar.
import Button from "@/components/Button";
import Container from "@/components/Container";
import { site } from "@/lib/site";

export default function CalendarError({ retry }) {
  return (
    <Container as="section" size="narrow" className="py-24">
      <title>{`Calendar couldn't load · ${site.name}`}</title>
      <div role="alert">
        <h1 className="text-3xl font-semibold tracking-tight">Calendar couldn&apos;t load</h1>
        <p className="mt-4 text-muted">We couldn&apos;t load club events. Please try again in a few minutes.</p>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={() => retry()}>Try again</Button>
        <Button href="/" variant="secondary">Go to the home page</Button>
      </div>
    </Container>
  );
}
