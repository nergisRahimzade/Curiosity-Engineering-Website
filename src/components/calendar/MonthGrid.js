"use client";
// W3D4-FE: FullCalendar v7 month grid. Its named time zone uses Temporal,
// so the day placement stays Pacific even on a browser in another zone.
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import classicTheme from "@fullcalendar/react/themes/classic";
import { CALENDAR_TIME_ZONE, formatEventTime } from "@/lib/calendar";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "./calendar.css";

export default function MonthGrid({ month, events }) {
  // Calendar IDs are strings; a numeric tie-breaker keeps the backend's
  // order (9 before 10) when two events start at the same instant.
  return (
    <div className="club-calendar" role="region" aria-label="Month calendar">
      <FullCalendar
        plugins={[classicTheme, dayGridPlugin]}
        initialView="dayGridMonth"
        initialDate={month}
        timeZone={CALENDAR_TIME_ZONE}
        locale="en-US"
        headerToolbar={false}
        height="auto"
        fixedWeekCount={false}
        showNonCurrentDates={false}
        editable={false}
        eventDisplay="block"
        eventOrder="start,numericId"
        eventOrderStrict
        eventInteractive
        events={events.map((event) => ({
          id: String(event.id), title: event.title,
          start: event.startsAt, end: event.endsAt,
          url: `#calendar-event-${event.id}`,
          extendedProps: { details: event, numericId: event.id },
        }))}
        eventContent={({ event, isStart }) => (
          <span className="block min-w-0 p-1 text-left whitespace-normal [overflow-wrap:anywhere]">
            <span className="block text-xs">{isStart ? formatEventTime(event.extendedProps.details.startsAt) : "Continues"}</span>
            <span className="line-clamp-2 font-medium">{event.title}</span>
            <span className="block text-xs">{event.extendedProps.details.typeLabel}</span>
          </span>
        )}
      />
      <p className="mt-3 text-sm text-muted">Select an event to jump to its details below.</p>
    </div>
  );
}
