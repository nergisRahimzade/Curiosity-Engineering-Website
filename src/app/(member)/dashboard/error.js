"use client";
// W3D2-FE: Error state for /dashboard, shown when a read fails (for example the
// database is down). A failure never looks like "you lead no projects".
import ErrorState from "@/components/ErrorState";

export default function DashboardError({ error, retry }) {
  return (
    <ErrorState
      error={error}
      retry={retry}
      title="Your dashboard couldn't load"
      tabTitle="Dashboard couldn't load"
    />
  );
}
