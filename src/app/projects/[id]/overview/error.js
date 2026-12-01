"use client";
// W3D2-FE: Error state for /projects/[id]/overview, shown when reading the
// project fails (database down, missing JWT_SECRET). Never "denied" or
// "not found", and never the error details, which could leak server info.
// Next 16 passes retry(), which reads the data again without a reload.
import { useEffect } from "react";
import Button from "@/components/Button";
import Container from "@/components/Container";
import { site } from "@/lib/site";

export default function ProjectOverviewError({ error, retry }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container as="section" size="narrow" className="py-24">
      {/* Next sends no <title> when a page fails; React moves this into <head>. */}
      <title>{`Project couldn't load · ${site.name}`}</title>
      <div role="alert">
        <h1 className="text-3xl font-semibold tracking-tight">This project couldn&apos;t load</h1>
        <p className="mt-4 text-muted">
          Something went wrong on our side. Please try again in a few minutes.
        </p>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={() => retry()}>Try again</Button>
        <Button href="/dashboard" variant="secondary">
          Go to your dashboard
        </Button>
      </div>
    </Container>
  );
}
