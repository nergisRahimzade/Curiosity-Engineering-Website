"use client";
// W3D3-FE: Error state for /activities. Shown when reading activities fails
// (for example the database is down), so a failure never looks like
// "No activities yet".
import ErrorState from "@/components/ErrorState";

export default function ActivitiesError({ error, retry }) {
  return (
    <ErrorState
      error={error}
      retry={retry}
      title="Activities couldn't load"
    />
  );
}
