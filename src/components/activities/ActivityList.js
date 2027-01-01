// W3D3-FE: The list of past activities on /activities, read on the server
// with getActivities() (W3D3-BE). Wrap it in <Suspense> with
// <ActivityListSkeleton /> as the fallback: the read waits for a request
// (cacheComponents), so it can't be part of the page's static shell.
//
// A failed read is NOT caught here on purpose. It throws to
// src/app/(public)/activities/error.js, so a database problem shows
// "Activities couldn't load" with Try again, never an empty list.

import EmptyState from "@/components/EmptyState";
import LineDrawing from "@/components/LineDrawing";
import { OfficerAction } from "@/components/SessionActions";
import { getActivities } from "@/lib/activities";
import ActivityPhoto from "./ActivityPhoto";

// "2026-03-14" → "Mar 14, 2026". The date has no time of day, so it's read
// in UTC; reading it in Pacific time would show the day before.
export function formatActivityDate(isoDate) {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default async function ActivityList() {
  // The backend already sorts newest first (date, then id). Keep that order.
  const activities = await getActivities();

  if (activities.length === 0) return <ActivitiesEmpty />;

  return (
    <ul className="space-y-16 sm:space-y-20">
      {activities.map((activity, index) => (
        <li key={activity.id}>
          <ActivityItem activity={activity} index={index} />
        </li>
      ))}
    </ul>
  );
}

// What shows without a photo, as on Home.
const drawings = ["solder", "lab", "talk"];

function ActivityItem({ activity: a, index }) {
  return (
    <article
      className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center sm:gap-10"
    >
      <div className="aspect-[16/10] overflow-hidden rounded-lg border border-line bg-raised">
        {/* No alt-text column exists yet (see the W3D3 handoffs), so the
            alt names the activity. */}
        {a.imageUrl ? <ActivityPhoto src={a.imageUrl} alt={`Photo from ${a.title}`} /> : <LineDrawing name={drawings[index % drawings.length]} />}
      </div>

      <div className="min-w-0">
        <h2 className="light-heading-small break-words">{a.title}</h2>
        <p className="mt-1 text-sm text-muted">
          <time dateTime={a.date}>{formatActivityDate(a.date)}</time>
        </p>
        {/* whitespace-pre-line keeps the officer's paragraph breaks. */}
        <p className="mt-4 leading-7 break-words whitespace-pre-line">{a.description}</p>
      </div>
    </article>
  );
}

// No activities in the database yet. Only shown after a successful read.
export function ActivitiesEmpty() {
  return (
    <EmptyState
      title="No activities yet"
      action={<OfficerAction href="/officer/activities#editor">Add activity</OfficerAction>}
    >
      Workshops, trips and competitions will show up here once officers add them.
    </EmptyState>
  );
}

// Grey blocks in the same layout, shown while activities load.
export function ActivityListSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading activities…</span>
      <ul aria-hidden="true" className="space-y-16 sm:space-y-20">
        {[0, 1].map((i) => (
          <li
            key={i}
            className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center sm:gap-10"
          >
            <div className="aspect-[16/10] animate-pulse rounded-lg bg-line/40 motion-reduce:animate-none" />
            <div>
              <div className="h-6 w-2/3 animate-pulse rounded-md bg-line/60 motion-reduce:animate-none" />
              <div className="mt-3 h-4 w-28 animate-pulse rounded-md bg-line/60 motion-reduce:animate-none" />
              <div className="mt-6 h-20 animate-pulse rounded-md bg-line/40 motion-reduce:animate-none" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
