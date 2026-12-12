// W3D4-FE: Request-time server read, kept behind the page's Suspense boundary.
import { getEvents, EVENT_TYPE_LABELS } from "@/lib/events";
import { pacificMonth } from "@/lib/calendar";
import EventCalendar from "@/components/calendar/EventCalendar";

export default async function CalendarData({ searchParams }) {
  // The existing API has no default limit. Fetch this small club calendar
  // once so navigating months and filtering do not need another request.
  const events = await getEvents();
  // Home links to an existing public event, so even a future event opens in
  // its own Pacific month. Invalid, repeated or deleted IDs use this month.
  const eventId = (await searchParams)?.event;
  const selectedEvent = events.find((event) => String(event.id) === eventId);
  const initialMonth = pacificMonth(selectedEvent?.startsAt ?? new Date());
  return (
    <EventCalendar
      key={selectedEvent?.id ?? initialMonth}
      events={events}
      initialMonth={initialMonth}
      typeLabels={EVENT_TYPE_LABELS}
    />
  );
}
