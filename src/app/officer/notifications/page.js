// W5D2-FE: /officer/notifications (architecture, "Pages and routes": "See and
// send event reminders").
//
// The events and sent counts are real. Sending is MOCKED until the email
// helper and a send route exist (sample-notifications.js).
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Button from "@/components/Button";
import Container from "@/components/Container";
import { OfficerDenied } from "@/components/officer/ContentPage";
import NotificationsManager from "@/components/officer/NotificationsManager";
import { getOfficerNotifications } from "@/lib/officer-notifications";

export const metadata = { title: "Notifications", robots: { index: false, follow: false } };

export default function NotificationsPage() {
  return (
    <Container as="section" className="py-16">
      <Button href="/officer" variant="ghost" size="sm" className="-ml-3">Officer home</Button>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">Notifications</h1>
      {/* Everything that depends on who's asking streams in (cacheComponents). */}
      <Suspense fallback={<p role="status" className="mt-8 text-muted">Loading reminders…</p>}>
        <Content />
      </Suspense>
    </Container>
  );
}

async function Content() {
  const result = await getOfficerNotifications();
  if (result.status === 401) redirect("/login");
  if (result.status === 403) return <OfficerDenied />;
  return (
    <>
      <p className="mt-3 max-w-prose text-muted">
        Every event gets a reminder 30 minutes and 5 minutes before it starts. You can also send one yourself.
      </p>
      {/* Remove with sample-notifications.js once real sending is connected. */}
      <p className="mt-6 max-w-prose rounded-lg border border-line bg-line/40 px-4 py-3 text-sm">
        <strong className="font-semibold">Sending isn&apos;t connected yet.</strong> These are the club&apos;s real events, but automatic reminders aren&apos;t running, and &ldquo;Send reminder&rdquo; is only a practice run. Nobody gets an email.
      </p>
      <NotificationsManager events={result.events} memberCount={result.memberCount} />
    </>
  );
}
