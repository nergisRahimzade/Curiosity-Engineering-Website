// Activities page (/activities). Added in setup/frontend-plan-alignment as a
// placeholder; W3D3-FE shows the real activities from the database
// (getActivities(), W3D3-BE) with their photos.
//
// The heading shows at once (static shell). The list waits for a request and
// the database, so it streams in behind <Suspense> (required with
// cacheComponents). A failed read reaches ./error.js.
import { Suspense } from "react";
import Container from "@/components/Container";
import ActivityList, { ActivityListSkeleton } from "@/components/activities/ActivityList";

export const metadata = {
  title: "Activities",
  description: "Past workshops, trips and events from the Curiosity Engineering Club.",
};

export default function ActivitiesPage() {
  return (
    <Container as="section" className="py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Activities</h1>
      <p className="mt-4 max-w-xl text-muted">
        What the club has been up to, newest first.
      </p>

      <div className="mt-10">
        <Suspense fallback={<ActivityListSkeleton />}>
          <ActivityList />
        </Suspense>
      </div>
    </Container>
  );
}
