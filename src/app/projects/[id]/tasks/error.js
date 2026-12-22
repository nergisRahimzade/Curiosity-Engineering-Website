"use client";
// W4D2-FE: Error state for /projects/[id]/tasks, shown when reading the tasks
// fails (database down, missing JWT_SECRET). Never "not on this project" or "not found".
import ErrorState from "@/components/ErrorState";

export default function ProjectTasksError({ error, retry }) {
  return (
    <ErrorState
      error={error}
      retry={retry}
      title="These tasks couldn't load"
      tabTitle="Tasks couldn't load"
      backHref="/dashboard"
      backLabel="Go to your dashboard"
    />
  );
}
