// W3D4-FE: Public calendar shell. Events stream in behind Suspense, like
// W3D3-FE's activities; database failures reach this route's error boundary.
import { Suspense } from "react";
import Container from "@/components/Container";
import PageBanner from "@/components/PageBanner";
import LoadingState from "@/components/LoadingState";
import CalendarData from "./CalendarData";

export const metadata = {
  title: "Calendar",
  description: "Conferences, competitions and meetings at the Curiosity Engineering Club, in Pacific time.",
};

export default function CalendarPage({ searchParams }) {
  return (
    <>
      <PageBanner title="Calendar">Conferences, competitions and club meetings. All dates and times are Pacific (PST or PDT).</PageBanner>
      <Container as="section" className="py-14 sm:py-20">
        <Suspense fallback={<LoadingState label="Loading events…" className="" />}>
          <CalendarData searchParams={searchParams} />
        </Suspense>
      </Container>
    </>
  );
}
