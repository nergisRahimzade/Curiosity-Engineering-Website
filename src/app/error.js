"use client";
// W5D4-FE: Error state for every page without its own error.js (Home, login,
// register, the style guide). The navbar and footer stay on screen.
import ErrorState from "@/components/ErrorState";

export default function AppError({ error, retry }) {
  return <ErrorState error={error} retry={retry} title="This page couldn't load" />;
}
