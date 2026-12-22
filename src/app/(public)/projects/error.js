"use client";
// Error state for /projects and /projects/[id]. Added in W3D1-FE.
// Shown when reading projects fails (for example the database is down).
import ErrorState from "@/components/ErrorState";

export default function ProjectsError({ error, retry }) {
  return (
    <ErrorState
      error={error}
      retry={retry}
      title="Projects couldn't load"
    />
  );
}
