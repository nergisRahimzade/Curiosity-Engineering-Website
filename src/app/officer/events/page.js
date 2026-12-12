// W3D5-FE: Officer event creation and editing with explicit Pacific time inputs.
import ContentPage from "@/components/officer/ContentPage";

export const metadata = { title: "Manage events", robots: { index: false, follow: false } };

export default function EventsPage({ searchParams }) {
  return <ContentPage kind="events" searchParams={searchParams} />;
}
