// W3D5-FE: Retry failed officer reads without disguising them as empty lists.
"use client";

import Button from "@/components/Button";
import Container from "@/components/Container";
import { site } from "@/lib/site";

export default function OfficerError({ retry }) {
  return <Container as="section" size="narrow" className="py-20">
    <title>{`Officer page couldn't load · ${site.name}`}</title>
    <div role="alert">
      <h1 className="text-3xl font-semibold tracking-tight">Officer page couldn&apos;t load</h1>
      <p className="mt-4 text-muted">Something went wrong while checking your access or loading the page. Please try again.</p>
    </div>
    <div className="mt-8 flex flex-wrap gap-3">
      <Button onClick={() => retry()}>Try again</Button>
      <Button href="/officer" variant="secondary">Officer home</Button>
    </div>
  </Container>;
}
