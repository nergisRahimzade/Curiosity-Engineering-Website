// W5D2-FE: /officer/notifications (architecture, "Pages and routes": "See and
// send event reminders"). Frontend 4: the day-before reminder and setup notices.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import Container from "@/components/Container";
import LoadingState from "@/components/LoadingState";
import { OfficerDenied } from "@/components/officer/ContentPage";
import NotificationsManager from "@/components/officer/NotificationsManager";
import { getOfficerNotifications } from "@/lib/officer-notifications";

export const metadata = { title: "Notifications", robots: { index: false, follow: false } };

export default function NotificationsPage() {
  return (
    <Container as="section" spacing="page">
      <BackLink href="/officer">Officer home</BackLink>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">Notifications</h1>
      {/* Everything that depends on who's asking streams in (cacheComponents). */}
      <Suspense fallback={<LoadingState label="Loading reminders…" />}>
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
      {/* Frontend 4: one day-before reminder (Backend 4) replaced the 30- and 5-minute ones. */}
      <p className="mt-4 max-w-prose text-muted">
        Each event gets one reminder email, the morning of the day before it starts. Project meetings go to the
        people on the project; other events go to the people who answered their RSVP form. You can also send one yourself.
      </p>
      <SetupNotices automatic={result.automatic} email={result.email} />
      <NotificationsManager events={result.events} />
    </>
  );
}

// What an officer must know before trusting the counts below. Nothing shows on
// the live site once email is set up.
const AUTOMATIC_TEXT = {
  elsewhere: "This copy of the site doesn't send automatic reminders: Vercel runs them on the live site only. The times below are when the live site sends them.",
  off: "Automatic reminders are turned off, so only Send reminder emails anyone.",
  unknown: "The reminder schedule has changed, so this page can't tell when automatic reminders go out. Ask the website team.",
};
const EMAIL_TEXT = {
  dry_run: "Test mode: reminder emails are only written to the server's log, never sent. The counts below still show who would have got one.",
  not_set_up: "Email isn't set up here, so reminders can't be sent. Ask the website team.",
};

function SetupNotices({ automatic, email }) {
  const notes = [AUTOMATIC_TEXT[automatic], EMAIL_TEXT[email]].filter(Boolean);
  if (notes.length === 0) return null;
  return (
    <div className="mt-6 max-w-prose space-y-2 rounded-md border border-line px-4 py-3 text-sm">
      {notes.map((note) => <p key={note}>{note}</p>)}
    </div>
  );
}
