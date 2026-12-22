"use client";
// W3D4-FE: A failed event read is an error, never an empty calendar.
import ErrorState from "@/components/ErrorState";

export default function CalendarError({ error, retry }) {
  return (
    <ErrorState
      error={error}
      retry={retry}
      title="Calendar couldn't load"
      message="We couldn't load club events. Please try again in a few minutes."
    />
  );
}
