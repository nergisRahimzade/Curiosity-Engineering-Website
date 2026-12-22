// W4D3-FE: /officer/meetings, every general and project meeting, so an officer
// can open one to take notes and attendance (/officer/meetings/[id]).
// Meetings themselves are added on /officer/events.
//
// Security: getOfficerMeetings() asks the database whether this person is an
// officer right now BEFORE reading anything; proxy.js only redirects.
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import Button from "@/components/Button";
import Container from "@/components/Container";
import LoadingState from "@/components/LoadingState";
import { OfficerDenied } from "@/components/officer/ContentPage";
import { formatEventDate, formatEventTime } from "@/lib/calendar";
import { getOfficerMeetings } from "@/lib/officer-meetings";

export const metadata = { title: "Meetings", robots: { index: false, follow: false } };

export default function MeetingsPage() {
  return (
    <Container as="section" spacing="page">
      <BackLink href="/officer">Officer home</BackLink>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">Meetings</h1>
      <Suspense fallback={<LoadingState label="Loading meetings…" />}>
        <Meetings />
      </Suspense>
    </Container>
  );
}

async function Meetings() {
  const result = await getOfficerMeetings();
  if (result.status === 401) redirect("/login");
  if (result.status === 403) return <OfficerDenied />;
  const { upcoming, past } = result;
  return (
    <>
      <p className="mt-4 max-w-prose text-muted">
        Open a meeting to mark attendance. Project meetings also take notes.
        Add or change meetings on the events page.
      </p>
      <Button href="/officer/events" variant="secondary" className="mt-6">Manage events</Button>
      <MeetingList heading="Upcoming" id="upcoming" meetings={upcoming} empty="No upcoming meetings." />
      <MeetingList heading="Past" id="past" meetings={past} empty="No past meetings yet." />
    </>
  );
}

function MeetingList({ heading, id, meetings, empty }) {
  return (
    <section aria-labelledby={`${id}-heading`} className="mt-12">
      <h2 id={`${id}-heading`} className="text-xl font-semibold tracking-tight">{heading}</h2>
      {meetings.length === 0 ? <p className="mt-4 text-muted">{empty}</p> : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {meetings.map((meeting) => (
            <li key={meeting.id}>
              <Link
                href={`/officer/meetings/${meeting.id}`}
                prefetch={false}
                className="-mx-2 block rounded px-2 py-4 break-words hover:bg-line/40 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="block font-medium text-accent underline underline-offset-4">{meeting.title}</span>
                <span className="mt-1 block text-sm text-muted">
                  {formatEventDate(meeting.startsAt)}, {formatEventTime(meeting.startsAt)} · {meeting.typeLabel}
                  {meeting.project ? ` · ${meeting.project.title}` : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
