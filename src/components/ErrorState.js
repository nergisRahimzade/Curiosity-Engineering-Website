"use client";
// W5D4-FE: The "couldn't load" screen. Every error.js uses it, so a failure
// always looks the same and always offers "Try again".
//
//   <ErrorState error={error} retry={retry} title="Calendar couldn't load" />
//
// It never shows the error's details: they could leak server info.
import { useEffect } from "react";
import Button from "@/components/Button";
import Container from "@/components/Container";
import { focusMainIfLost } from "@/lib/focus";
import { site } from "@/lib/site";

export default function ErrorState({
  error,
  retry, // Next 16 passes this to error.js. It reads the data again without a reload.
  title,
  tabTitle = title,
  message = "Something went wrong on our side. Please try again in a few minutes.",
  backHref = "/",
  backLabel = "Go to the home page",
  size,
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // W6D1-FE: "Try again" replaces this screen, and its focused button with it.
  useEffect(() => focusMainIfLost, []);

  return (
    <Container as="section" size={size} spacing="message">
      {/* Next sends no <title> when a page fails; React moves this into <head>. */}
      <title>{`${tabTitle} · ${site.name}`}</title>
      <div role="alert">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-4 text-muted">{message}</p>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={() => retry()}>Try again</Button>
        <Button href={backHref} variant="secondary">{backLabel}</Button>
      </div>
    </Container>
  );
}
