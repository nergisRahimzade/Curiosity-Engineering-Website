// Projects grid for /projects. Added in setup; W3D1-FE links cards to
// /projects/[id], uses h2 titles and shows only public fields.
//
// W5D4-FE: A failed read is NOT caught here on purpose. It throws to
// src/app/(public)/projects/error.js, whose "Try again" reads the data again.
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import LineDrawing from "@/components/LineDrawing";
import PictureCard, { PictureCards, PictureCardsSkeleton } from "@/components/PictureCard";
import { JoinButton, OfficerAction } from "@/components/SessionActions";
import ActivityPhoto from "@/components/activities/ActivityPhoto";
import { getPublicProjects } from "@/lib/projects";

// Fetches projects and lays them out as cards. Wrap in <Suspense> with
// <ProjectGridSkeleton /> as the fallback.
export default async function ProjectGrid() {
  const projects = await getPublicProjects();

  if (projects.length === 0) return <ProjectsEmpty />;

  return (
    <PictureCards>
      {projects.map((p, i) => (
        <li key={p.id}>
          {/* h2, because the cards sit straight under the page's h1 (W3D1-FE, axe heading-order). */}
          <PictureCard
            href={`/projects/${p.id}`}
            titleAs="h2"
            title={p.title}
            picture={p.imageUrl ? <ActivityPhoto src={p.imageUrl} alt="" /> : <LineDrawing name={drawings[i % drawings.length]} />}
          >
            {[p.statusLabel, p.dateLabel, p.summary].filter(Boolean).join(". ")}
          </PictureCard>
        </li>
      ))}
    </PictureCards>
  );
}

// What a card shows without a photo, as on Home.
const drawings = ["chip", "tools", "car", "solder", "lab", "screen"];

// The status as a text label ("Active", "Completed"), never colour alone.
// Status is free text for now, so every value gets the neutral tone.
// W3D2-FE: whether a project is published, for leads and officers only
// (the dashboard and the overview editor). Public pages never show it:
// everything they list is published.
export function PublishedBadge({ isPublic }) {
  return isPublic ? <Badge tone="success">Published</Badge> : <Badge>Not published</Badge>;
}

export function ProjectStatus({ label, className = "" }) {
  return (
    // W6D4-FE: officers type the status themselves, so a long one may wrap.
    <Badge className={`max-w-full whitespace-normal! ${className}`}>
      <span className="sr-only">Status: </span>
      {label}
    </Badge>
  );
}

// "No projects yet" state. Shown when no public projects exist.
export function ProjectsEmpty() {
  return (
    <EmptyState
      title="No projects yet"
      action={
        <>
          <JoinButton />
          <OfficerAction href="/officer/projects#editor">Add project</OfficerAction>
        </>
      }
    >
      The club&apos;s projects will show up here once they&apos;re added.
      Want to start one?
    </EmptyState>
  );
}

// Same grid with grey blocks, shown while projects load.
export function ProjectGridSkeleton() {
  return <PictureCardsSkeleton label="Loading projects…" />;
}
