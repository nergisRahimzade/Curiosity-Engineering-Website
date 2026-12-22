// W3D4-FE: Complete public event details, used by the phone and desktop list.
import Link from "next/link";
import Badge from "@/components/Badge";
import { formatEventDate, formatEventTime } from "@/lib/calendar";

export default function EventDetails({ event }) {
  const startDate = formatEventDate(event.startsAt);
  const endDate = formatEventDate(event.endsAt);

  return (
    <article
      id={`calendar-event-${event.id}`}
      tabIndex={-1}
      className="scroll-mt-6 rounded-md py-6 focus:outline-2 focus:outline-offset-4 focus:outline-accent"
    >
      {/* W5D3-FE: the type goes under the title on phones, so the title gets the full width.
          W6D4-FE: no break-words here. It switches "anywhere" off, and then one very
          long word made the whole page scroll sideways on a phone. */}
      <div className="flex flex-col items-start gap-2 sm:flex-row sm:gap-3">
        <h3 className="min-w-0 text-lg sm:flex-1 font-semibold tracking-tight [overflow-wrap:anywhere]">
          {event.title}
        </h3>
        <Badge>{event.typeLabel}</Badge>
      </div>
      <p className="mt-2 text-sm leading-6">
        <time dateTime={event.startsAt}>{startDate}, {formatEventTime(event.startsAt)}</time>
        {" – "}
        <time dateTime={event.endsAt}>
          {endDate !== startDate ? `${endDate}, ` : ""}{formatEventTime(event.endsAt)}
        </time>
      </p>
      <p className="mt-2 break-words whitespace-pre-line text-muted [overflow-wrap:anywhere]">
        {event.location || "Location to be announced"}
      </p>
      {/* Only the backend's public project object is safe to show or link.
          A projectId by itself may belong to a private or archived project. */}
      {event.project && (
        <p className="mt-2 text-sm break-words [overflow-wrap:anywhere]">
          Project: <Link
            href={`/projects/${event.project.id}`}
            className="rounded-sm text-accent underline underline-offset-4 hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >{event.project.title}</Link>
        </p>
      )}
    </article>
  );
}
