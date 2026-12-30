// Home page (/). Added in W2D4-FE. Featured projects come from getPublicProjects()
// (the same data layer as /projects). W3D4-FE connects the next three events.
// W3D1-BE: Stream featured projects while the rest of Home renders immediately.
//
// Redesigned on 2026-12-29 from Coby's demo. The look is described in docs/style-guide.md, and what's still a
// placeholder in docs/handoffs/home-redesign.md. Sections are separated by empty space only.
import { Suspense } from "react";
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import Button from "@/components/Button";
import Container from "@/components/Container";
import LineDrawing from "@/components/LineDrawing";
import OpeningAnimation from "@/components/OpeningAnimation";
import PictureCard, { PictureCards, PictureCardsSkeleton } from "@/components/PictureCard";
import SectionHeading from "@/components/SectionHeading";
import { formatActivityDate } from "@/components/activities/ActivityList";
import ActivityPhoto from "@/components/activities/ActivityPhoto";
import Banner from "@/components/home/Banner";
import HeadingSketch from "@/components/home/HeadingSketch";
import OfficerList from "@/components/home/OfficerList";
import { OfficerDenied } from "@/components/officer/ContentPage";
import { getActivities } from "@/lib/activities";
import { formatEventDate, formatEventTime } from "@/lib/calendar";
import { getEvents } from "@/lib/events";
import { getPublicProjects } from "@/lib/projects";

// The one-line pitch. Kept here, not in site.js, so the shared site
// description (used for search engines) stays unchanged.
const pitch = "Build real-world hardware and software projects together, from robotics to autonomous systems.";

// Plenty of empty space between the sections: 12rem on a computer, 7rem on a phone.
const section = "py-14 sm:py-24";

export default function HomePage({ searchParams }) {
  return (
    <>
      {/* Covers the page while it plays, once per visit. Nothing below depends on it. */}
      <OpeningAnimation />

      <Banner>{pitch}</Banner>

      {/* Only for members sent here from an officer page. No fallback: everyone
          else would see a loading box flash for nothing. */}
      <Suspense fallback={null}>
        <OfficerNotice searchParams={searchParams} />
      </Suspense>

      {/* The headings stay outside Suspense, so they don't jump in later and
          each section always says what happened. */}
      <Container as="section" aria-labelledby="featured-projects" className={section}>
        <SectionHeading id="featured-projects" sketch={<HeadingSketch name="rocket" />}>Featured projects</SectionHeading>
        <Suspense fallback={<PictureCardsSkeleton label="Loading projects…" />}>
          <FeaturedProjects />
        </Suspense>
      </Container>

      <Container as="section" aria-labelledby="recent-activities" className={section}>
        <SectionHeading id="recent-activities" sketch={<HeadingSketch name="handAndLed" />}>Recent activities</SectionHeading>
        <Suspense fallback={<PictureCardsSkeleton label="Loading activities…" />}>
          <RecentActivities />
        </Suspense>
      </Container>

      <Container as="section" aria-labelledby="next-events" className={section}>
        <SectionHeading id="next-events" sketch={<HeadingSketch name="helmet" />}>Next events</SectionHeading>
        <Suspense fallback={<PictureCardsSkeleton label="Loading upcoming events…" />}>
          <UpcomingEvents />
        </Suspense>
        <Button href="/calendar" variant="ghost" className="mt-6 -ml-5">See full calendar</Button>
      </Container>

      <Container as="section" aria-labelledby="officers" className={section}>
        {/* The one heading that's centered and blue (Coby, 2026-12-29). */}
        <SectionHeading id="officers" className="justify-center [&>h2]:text-accent">Meet the officers</SectionHeading>
        <OfficerList />
      </Container>
    </>
  );
}

// proxy.js adds ?officer=required when it sends a member away from /officer.
// It's only a message: typing that address yourself shows it, and gives nothing.
async function OfficerNotice({ searchParams }) {
  if ((await searchParams).officer !== "required") return null;
  return <Container className="pt-12"><OfficerDenied sentHome /></Container>;
}

// Keep the database wait inside the featured section's Suspense boundary.
async function FeaturedProjects() {
  // Same source as the /projects page. If it fails, say so here instead of
  // breaking the whole Home page or looking as if the club has no projects.
  let featured;
  try {
    featured = (await getPublicProjects()).slice(0, 3);
  } catch (error) {
    unstable_rethrow(error);
    console.error("Project read failed:", error?.code ?? error?.name);
    return <p className="text-muted">Projects couldn&apos;t load. Try the projects page again in a few minutes.</p>;
  }

  if (!featured.length) return <p className="text-muted">No projects yet. The first ones will show up here.</p>;
  return (
    <PictureCards>
      {featured.map((p, i) => (
        <li key={p.id}>
          <PictureCard href={`/projects/${p.id}`} title={p.title} picture={<Picture src={p.imageUrl} drawing={projectDrawings[i]} />}>
            {[p.dateLabel, p.summary].filter(Boolean).join(". ")}
          </PictureCard>
        </li>
      ))}
    </PictureCards>
  );
}

// The three latest activities, with their own loading and failure state like the other two sections.
async function RecentActivities() {
  let recent;
  try {
    recent = (await getActivities()).slice(0, 3);
  } catch (error) {
    unstable_rethrow(error);
    console.error("Home activity read failed:", error?.code ?? error?.name);
    return <p className="text-muted">Activities couldn&apos;t load. Try the activities page again in a few minutes.</p>;
  }

  if (!recent.length) return <p className="text-muted">No activities yet. The first ones will show up here.</p>;
  return (
    <PictureCards>
      {recent.map((a, i) => (
        <li key={a.id}>
          <PictureCard href="/activities" title={a.title} picture={<Picture src={a.imageUrl} drawing={activityDrawings[i]} />}>
            {formatActivityDate(a.date)}. {a.description}
          </PictureCard>
        </li>
      ))}
    </PictureCards>
  );
}

// W3D4-FE: This read has its own loading/failure state so an unavailable
// calendar does not hide the club introduction or the featured projects.
async function UpcomingEvents() {
  // Read the clock only after a request arrives (cacheComponents).
  await connection();
  let events;
  try {
    events = await getEvents({ from: new Date(), limit: 3 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("Home event read failed:", error?.code ?? error?.name);
    return <p className="text-muted">Upcoming events couldn&apos;t load. Try the full calendar again in a few minutes.</p>;
  }

  if (!events.length) return <p className="text-muted">No upcoming events yet. Check back for the next club meeting.</p>;
  return (
    <PictureCards>
      {events.map((event) => (
        <li key={event.id}>
          {/* `reload`: a full navigation resets a calendar Next may have kept alive
              after the visitor browsed away from this event's month. */}
          <PictureCard
            reload
            href={`/calendar?event=${event.id}#calendar-event-${event.id}`}
            title={event.title}
            picture={<LineDrawing name={eventDrawings[event.type] ?? "talk"} />}
          >
            <time dateTime={event.startsAt}>
              {formatEventDate(event.startsAt)}, {formatEventTime(event.startsAt)}
            </time>
            . {event.typeLabel}.
          </PictureCard>
        </li>
      ))}
    </PictureCards>
  );
}

// What a card shows without a photo. Events have no photos at all, so theirs says what kind of event it is.
const projectDrawings = ["chip", "tools", "car"];
const activityDrawings = ["solder", "lab", "talk"];
const eventDrawings = { project_meeting: "tools", general_meeting: "talk", competition: "cup", conference: "screen" };

function Picture({ src, drawing }) {
  if (!src) return <LineDrawing name={drawing} />;
  // alt="": the card's title right below already names it. ActivityPhoto also says so when a photo can't load.
  return <ActivityPhoto src={src} alt="" />;
}
