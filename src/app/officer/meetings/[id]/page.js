// W4D3-FE: /officer/meetings/[id], the officer meeting page (architecture,
// "Pages and routes": "Meeting notes + attendee list"). Attendance for general
// and project meetings; notes for project meetings only (Nergis, Dec 13, 2026).
//
// Security: getOfficerMeeting() asks the database whether this person is an
// officer right now BEFORE reading anything; every save goes through the
// W4D2-BE API, which checks again.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import Button from "@/components/Button";
import Container from "@/components/Container";
import AttendanceList from "@/components/officer/AttendanceList";
import { OfficerDenied } from "@/components/officer/ContentPage";
import MeetingNotes from "@/components/officer/MeetingNotes";
import { formatEventDate, formatEventTime } from "@/lib/calendar";
import { getOfficerMeeting } from "@/lib/officer-meetings";
import { parseProjectId } from "@/lib/projects";

export const metadata = { title: "Meeting", robots: { index: false, follow: false } };

export default function MeetingPage({ params }) {
  return (
    <Container as="section" spacing="page">
      <BackLink href="/officer/meetings">All meetings</BackLink>
      <Suspense fallback={<MeetingSkeleton />}>
        <Meeting params={params} />
      </Suspense>
    </Container>
  );
}

async function Meeting({ params }) {
  const id = parseProjectId((await params).id);
  const result = id ? await getOfficerMeeting(id) : { status: 404 };
  if (result.status === 401) redirect("/login");
  if (result.status === 403) return <><h1 className="mt-8 text-3xl font-semibold tracking-tight">Meeting</h1><OfficerDenied /></>;
  if (result.status === 404) return <NotFound />;

  const { meeting, takesNotes, notes, people } = result;
  return (
    <>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight break-words">{meeting.title}</h1>
      <p className="mt-4 text-muted">
        <time dateTime={meeting.startsAt}>{formatEventDate(meeting.startsAt)}, {formatEventTime(meeting.startsAt)}</time>
        {" · "}{meeting.typeLabel}
        {meeting.location ? ` · ${meeting.location}` : ""}
        {meeting.project ? ` · ${meeting.project.title}` : ""}
      </p>

      <AttendanceList eventId={meeting.id} initialPeople={people} isProjectMeeting={takesNotes} />

      {takesNotes ? (
        <MeetingNotes eventId={meeting.id} initialNotes={notes} />
      ) : (
        <section aria-labelledby="notes-heading" className="mt-12 border-t border-line pt-10">
          <h2 id="notes-heading" className="text-xl font-semibold tracking-tight">Meeting notes</h2>
          <p className="mt-2 text-muted">Notes are kept for project meetings only. This is a general meeting.</p>
        </section>
      )}
    </>
  );
}

function NotFound() {
  return (
    <div className="mt-8">
      <h1 className="text-3xl font-semibold tracking-tight">Meeting not found</h1>
      <p className="mt-4 text-muted">
        This meeting doesn&apos;t exist, or the event isn&apos;t a general or project meeting.
      </p>
      <Button href="/officer/meetings" className="mt-6">See all meetings</Button>
    </div>
  );
}

function MeetingSkeleton() {
  return (
    <div className="mt-8" aria-busy="true">
      <p role="status" className="sr-only">Loading meeting…</p>
      <div className="h-8 w-2/3 animate-pulse motion-reduce:animate-none rounded bg-line/60" />
      <div className="mt-4 h-5 w-1/2 animate-pulse motion-reduce:animate-none rounded bg-line/40" />
      <div className="mt-12 h-64 animate-pulse motion-reduce:animate-none rounded-lg border border-line bg-line/40" />
    </div>
  );
}
