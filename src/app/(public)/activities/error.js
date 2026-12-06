"use client";
// W3D3-FE: Error state for /activities. Shown when reading activities fails
// (for example the database is down), so a failure never looks like
// "No activities yet". retry() (Next 16) reads the data again without a
// full reload. Error details are never shown: they could leak server info.
import { useEffect } from "react";
import Button from "@/components/Button";
import Container from "@/components/Container";
import { site } from "@/lib/site";

export default function ActivitiesError({ error, retry }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container as="section" size="narrow" className="py-24">
      {/* A failed page gets no <title> from Next, so the tab would be blank. */}
      <title>{`Activities couldn't load · ${site.name}`}</title>
      <div role="alert">
        <h1 className="text-3xl font-semibold tracking-tight">
          Activities couldn&apos;t load
        </h1>
        <p className="mt-4 text-muted">
          Something went wrong on our side. Please try again in a few minutes.
        </p>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={() => retry()}>Try again</Button>
        <Button href="/" variant="secondary">
          Go to the home page
        </Button>
      </div>
    </Container>
  );
}
