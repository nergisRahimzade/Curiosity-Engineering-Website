"use client";
// W4D5-FE: Error state for /rsvp/[formId], shown when reading the form fails
// (database down, missing JWT_SECRET). Never "not found".
import ErrorState from "@/components/ErrorState";

export default function RsvpError({ error, retry }) {
  return (
    <ErrorState
      error={error}
      retry={retry}
      title="This RSVP form couldn't load"
      tabTitle="RSVP form couldn't load"
      backHref="/dashboard"
      backLabel="Go to your dashboard"
    />
  );
}
