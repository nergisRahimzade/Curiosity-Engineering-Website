// W5D2-FE: /officer/notifications (architecture, "Pages and routes": "See and
// send event reminders").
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
      <p className="mt-4 max-w-prose text-muted">
        Reminders go out 30 minutes and 5 minutes before an event starts. You can also send one yourself.
      </p>
      <NotificationsManager events={result.events} />
    </>
  );
}
