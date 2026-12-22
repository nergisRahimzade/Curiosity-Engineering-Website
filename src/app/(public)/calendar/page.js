// W3D4-FE: Public calendar shell. Events stream in behind Suspense, like
// W3D3-FE's activities; database failures reach this route's error boundary.
import { Suspense } from "react";
import Container from "@/components/Container";
import LoadingState from "@/components/LoadingState";
import CalendarData from "./CalendarData";

export const metadata = {
  title: "Calendar",
  description: "Conferences, competitions and meetings at the Curiosity Engineering Club, in Pacific time.",
};

export default function CalendarPage({ searchParams }) {
  return (
    <Container as="section" spacing="page">
      <h1 className="text-3xl font-semibold tracking-tight">Calendar</h1>
      <p className="mt-4 max-w-xl text-muted">
        Conferences, competitions and club meetings. All dates and times are Pacific (PST or PDT).
      </p>
      <div className="mt-10">
        <Suspense fallback={<LoadingState label="Loading events…" className="" />}>
          <CalendarData searchParams={searchParams} />
        </Suspense>
      </div>
    </Container>
  );
}
