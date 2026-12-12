"use client";
// W3D4-FE: Shared month/type controls and the phone-friendly event list.
// The grid is an enhancement: the list is also present in the server HTML.
import { useId, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Button from "@/components/Button";
import EventDetails from "./EventDetails";
import { eventsInMonth, formatMonth, pacificMonth, shiftMonth } from "@/lib/calendar";

const MonthGrid = dynamic(() => import("./MonthGrid"), {
  ssr: false,
  loading: () => <p role="status" className="py-12 text-muted">Loading month grid…</p>,
});

// Do not download or mount a calendar grid on phones. A resize keeps the
// current month and filter because those belong to this parent component.
function subscribeToWidth(callback) {
  const media = window.matchMedia("(min-width: 768px)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
const isWide = () => window.matchMedia("(min-width: 768px)").matches;
const serverWidth = () => false;

export default function EventCalendar({ events, initialMonth, typeLabels }) {
  const typeId = useId();
  const [month, setMonth] = useState(initialMonth);
  const [type, setType] = useState("");
  const [showGrid, setShowGrid] = useState(true);
  const wide = useSyncExternalStore(subscribeToWidth, isWide, serverWidth);
  const selected = eventsInMonth(events, month, type);
  const monthLabel = formatMonth(month);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <label htmlFor={typeId} className="block text-sm font-medium">Event type</label>
          <select
            id={typeId}
            value={type}
            onChange={(event) => setType(event.target.value)}
            className="mt-2 h-11 max-w-full rounded-md border border-line bg-background px-3 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <option value="">All types</option>
            {Object.entries(typeLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div className="hidden md:block">
          <Button
            variant="secondary"
            aria-expanded={showGrid}
            aria-controls="month-grid"
            onClick={() => setShowGrid(!showGrid)}
          >{showGrid ? "Hide month grid" : "Show month grid"}</Button>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <h2 className="text-2xl font-semibold tracking-tight">{monthLabel}</h2>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Choose month">
          <Button variant="secondary" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>Previous</Button>
          <Button variant="secondary" onClick={() => setMonth(pacificMonth(new Date()))}>Today</Button>
          <Button variant="secondary" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}>Next</Button>
        </div>
      </div>

      <p role="status" aria-atomic="true" className="mt-4 text-sm text-muted">
        {selected.length} {selected.length === 1 ? "event" : "events"} in {monthLabel}
        {type ? ` · ${typeLabels[type]}` : ""}
      </p>

      <div id="month-grid" className="mt-6 hidden md:block" hidden={!showGrid}>
        {wide && showGrid && <MonthGrid key={month} month={month} events={selected} />}
      </div>

      <section aria-label={`Event details for ${monthLabel}`} className="mt-6">
        {selected.length ? (
          <ul className="divide-y divide-line border-y border-line">
            {selected.map((event) => <li key={event.id}><EventDetails event={event} /></li>)}
          </ul>
        ) : (
          <div className="rounded-lg border border-dashed border-line px-6 py-12 text-center">
            <h3 className="text-lg font-semibold">{type ? "No matching events this month" : "No events this month"}</h3>
            <p className="mt-2 text-sm text-muted">
              {type ? "Try All types or choose another month." : "Choose another month or check back for new club events."}
            </p>
            {type && <Button variant="ghost" className="mt-4" onClick={() => setType("")}>Show all types</Button>}
          </div>
        )}
      </section>
    </div>
  );
}
