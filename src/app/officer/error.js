"use client";
// W3D5-FE: Retry failed officer reads without disguising them as empty lists.
// Covers every /officer page. The way out is the dashboard, because Officer
// home does the same access check and may be failing too.
import ErrorState from "@/components/ErrorState";

export default function OfficerError({ error, retry }) {
  return (
    <ErrorState
      error={error}
      retry={retry}
      title="Officer page couldn't load"
      message="Something went wrong while checking your access or loading the page. Please try again in a few minutes."
      backHref="/dashboard"
      backLabel="Go to your dashboard"
    />
  );
}
