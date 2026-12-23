// Home page (/). Added in W2D4-FE. Featured projects come from getPublicProjects()
// (the same data layer as /projects). W3D4-FE connects the next three events.
// W3D1-BE: Stream featured projects while the rest of Home renders immediately.
import { Suspense } from "react";
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import Badge from "@/components/Badge";
import BannerTitle from "@/components/BannerTitle";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Container from "@/components/Container";
import LoadingState from "@/components/LoadingState";
import OpeningAnimation from "@/components/OpeningAnimation";
import { JoinOrHomeButton } from "@/components/SessionActions";
import { OfficerDenied } from "@/components/officer/ContentPage";
import ProjectSketches from "@/components/ProjectSketches";
import { ProjectGridSkeleton } from "@/components/projects/ProjectGrid";
import { getPublicProjects } from "@/lib/projects";
import { getEvents } from "@/lib/events";
import { formatEventDate, formatEventTime } from "@/lib/calendar";
import { site } from "@/lib/site";

// The one-line pitch. Kept here, not in site.js, so the shared site
// description (used for search engines) stays unchanged.
const pitch =
  "Build real-world hardware and software projects together—from robotics to autonomous systems.";

export default function HomePage({ searchParams }) {
  return (
    <>
      {/* Covers the page while it plays, once per visit. Nothing below depends on it. */}
      <OpeningAnimation />

      {/* The banner, laid out like apple.com/store (Coby's reference): the title on the left, the
          pitch and the main actions on the right. "See projects" is the main action, Join
          (or your dashboard, once you're logged in) sits next to it. */}
      <section>
        <Container className="flex flex-col gap-8 py-10 sm:py-14 md:flex-row md:items-center md:justify-between">
          <BannerTitle />
          <div className="max-w-md md:text-right">
            <p className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{pitch}</p>
            <div className="mt-6 flex flex-wrap gap-3 md:justify-end">
              <Button href="/projects">See projects</Button>
              <JoinOrHomeButton />
            </div>
          </div>
        </Container>
      </section>

      {/* Only for members sent here from an officer page. No fallback: everyone
          else would see a loading box flash for nothing. */}
      <Suspense fallback={null}>
        <OfficerNotice searchParams={searchParams} />
      </Suspense>

      {/* Featured projects. The heading stays outside Suspense, so it doesn't
          jump in later and the section always says what happened. */}
      <Container as="section" className="py-8 sm:py-12">
        <div className="flex items-end gap-4 sm:gap-8">
          <h2 className="text-2xl font-semibold tracking-tight">Featured projects</h2>
          <ProjectSketches className="-mt-6 h-24 shrink-0 sm:h-40" />
        </div>
        <div className="mt-6">
          <Suspense fallback={<ProjectGridSkeleton />}>
            <FeaturedProjects />
          </Suspense>
        </div>
      </Container>

      {/* Next three events. Each row opens that event's month and details. */}
      <Container as="section" className="py-8 sm:py-12">
        <h2 className="text-2xl font-semibold tracking-tight">Next events</h2>
        <Suspense fallback={<LoadingState label="Loading upcoming events…" className="mt-6" />}>
          <UpcomingEvents />
        </Suspense>
        <div className="mt-6">
          <Button href="/calendar" variant="ghost" className="-ml-5">See full calendar</Button>
        </div>
      </Container>
    </>
  );
}

// proxy.js adds ?officer=required when it sends a member away from /officer.
// It's only a message: typing that address yourself shows it, and gives nothing.
async function OfficerNotice({ searchParams }) {
  if ((await searchParams).officer !== "required") return null;
  return <Container className="pb-4"><OfficerDenied sentHome /></Container>;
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
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {featured.map((p) => (
        <li key={p.id}>
          {/* W3D1-FE: links to the project's page. The team line was
              removed (names are membership data; see projects.js). */}
          <Card
            href={`/projects/${p.id}`}
            eyebrow={p.dateLabel || null}
            title={p.title}
          >
            <span className="line-clamp-4">{p.summary}</span>
          </Card>
        </li>
      ))}
    </ul>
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
    return <p className="mt-6 text-muted">Upcoming events couldn&apos;t load. Try the full calendar again in a few minutes.</p>;
  }

  if (!events.length) return <p className="mt-6 text-muted">No upcoming events yet. Check back for the next club meeting.</p>;
  return (
    <ul className="mt-6 divide-y divide-line border-y border-line">
      {events.map((event) => (
        <li key={event.id}>
          {/* A full navigation resets a calendar Next may have kept alive
              after the visitor browsed away from this event's month. */}
          <a
            href={`/calendar?event=${event.id}#calendar-event-${event.id}`}
            className="-mx-3 flex flex-col gap-2 rounded-md px-3 py-4 hover:bg-line/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:flex-row sm:items-center sm:gap-4"
          >
            <time dateTime={event.startsAt} className="text-sm text-muted sm:w-60 sm:shrink-0">
              {formatEventDate(event.startsAt)}, {formatEventTime(event.startsAt)}
            </time>
            <span className="min-w-0 font-medium break-words [overflow-wrap:anywhere] sm:flex-1">{event.title}</span>
            <Badge className="self-start">{event.typeLabel}</Badge>
          </a>
        </li>
      ))}
    </ul>
  );
}
