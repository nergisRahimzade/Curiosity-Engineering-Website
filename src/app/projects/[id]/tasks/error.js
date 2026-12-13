"use client";
// W4D2-FE: Error state for /projects/[id]/tasks, shown when reading the tasks
// fails (database down, missing JWT_SECRET). Never "not on this project" or
// "not found", and never the error details, which could leak server info.
import { useEffect } from "react";
import Button from "@/components/Button";
import Container from "@/components/Container";
import { site } from "@/lib/site";

export default function ProjectTasksError({ error, retry }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container as="section" className="py-24">
      {/* Next sends no <title> when a page fails; React moves this into <head>. */}
      <title>{`Tasks couldn't load · ${site.name}`}</title>
      <div role="alert">
        <h1 className="text-3xl font-semibold tracking-tight">These tasks couldn&apos;t load</h1>
        <p className="mt-4 text-muted">Something went wrong on our side. Please try again in a few minutes.</p>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={() => retry()}>Try again</Button>
        <Button href="/dashboard" variant="secondary">Go to your dashboard</Button>
      </div>
    </Container>
  );
}
