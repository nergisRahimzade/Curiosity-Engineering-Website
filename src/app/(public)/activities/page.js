// Activities page (/activities). Added in setup/frontend-plan-alignment as a
// placeholder; W3D3-FE shows the real activities from the database
// (getActivities(), W3D3-BE) with their photos.
//
// The heading shows at once (static shell). The list waits for a request and
// the database, so it streams in behind <Suspense> (required with
// cacheComponents). A failed read reaches ./error.js.
import { Suspense } from "react";
import Container from "@/components/Container";
import LoadingState from "@/components/LoadingState";
import PageBanner from "@/components/PageBanner";
import ActivityList from "@/components/activities/ActivityList";

export const metadata = {
  title: "Activities",
  description: "Past workshops, trips and events from the Curiosity Engineering Club.",
};

export default function ActivitiesPage() {
  return (
    <>
      <PageBanner title="Activities">What the club has been up to, newest first.</PageBanner>
      <Container as="section" className="py-14 sm:py-20">
        <Suspense fallback={<LoadingState label="Loading activities…" className="" />}>
          <ActivityList />
        </Suspense>
      </Container>
    </>
  );
}
