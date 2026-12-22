"use client";
// W3D2-FE: Error state for /projects/[id]/overview, shown when reading the
// project fails (database down, missing JWT_SECRET). Never "denied" or "not found".
import ErrorState from "@/components/ErrorState";

export default function ProjectOverviewError({ error, retry }) {
  return (
    <ErrorState
      error={error}
      retry={retry}
      size="narrow"
      title="This project couldn't load"
      tabTitle="Project couldn't load"
      backHref="/dashboard"
      backLabel="Go to your dashboard"
    />
  );
}
