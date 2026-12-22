"use client";
// W3D2-FE: Error state for /dashboard, shown when reading the user's projects
// fails (for example the database is down). A failure never looks like
// "you lead no projects". No error details are shown.
import { useEffect } from "react";
import Button from "@/components/Button";
import Container from "@/components/Container";
import { site } from "@/lib/site";

export default function DashboardError({ error, retry }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container as="section" spacing="message">
      {/* Next sends no <title> when a page fails; React moves this into <head>. */}
      <title>{`Dashboard couldn't load · ${site.name}`}</title>
      <div role="alert">
        <h1 className="text-3xl font-semibold tracking-tight">Your dashboard couldn&apos;t load</h1>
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
