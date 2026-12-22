// Projects grid for /projects. Added in setup; W3D1-FE links cards to
// /projects/[id], uses h2 titles and shows only public fields.
//
// W5D4-FE: A failed read is NOT caught here on purpose. It throws to
// src/app/(public)/projects/error.js, whose "Try again" reads the data again.
import Image from "next/image";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import EmptyState from "@/components/EmptyState";
import { JoinButton, OfficerAction } from "@/components/SessionActions";
import { getPublicProjects } from "@/lib/projects";

const gridClass = "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";

// Fetches projects and lays them out as cards. Wrap in <Suspense> with
// <ProjectGridSkeleton /> as the fallback.
export default async function ProjectGrid() {
  const projects = await getPublicProjects();

  if (projects.length === 0) return <ProjectsEmpty />;

  // Only reserve an image area when at least one project has a photo, so
  // a list with no photos doesn't fill up with empty grey boxes.
  const showMedia = projects.some((p) => p.imageUrl);

  return (
    <>
      <ul className={gridClass}>
        {projects.map((p, i) => (
          <li key={p.id}>
            <ProjectCard project={p} showMedia={showMedia} priority={i < 3} />
          </li>
        ))}
      </ul>
    </>
  );
}

function ProjectCard({ project: p, showMedia, priority }) {
  return (
    <Card
      href={`/projects/${p.id}`}
      // W3D1-FE: h2, because the cards sit straight under the page's h1
      // (axe heading-order). Card's default stays h3 for sections like the
      // Home page's "Featured projects" h2.
      titleAs="h2"
      media={
        showMedia &&
        (p.imageUrl ? (
          // alt="" because the card title right below already names the
          // project; repeating it would make screen readers say it twice.
          <Image
            unoptimized // W3D3-BE: delivery checks visibility on every request.
            src={p.imageUrl}
            alt=""
            width={800}
            height={600}
            sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
            priority={priority}
            className="block"
          />
        ) : (
          <div aria-hidden="true" className="h-full w-full" />
        ))
      }
      eyebrow={p.dateLabel || null}
      title={p.title}
      footer={p.statusLabel && <ProjectStatus label={p.statusLabel} />}
    >
      {/* W6D4-FE: four lines at most, or one long summary stretches its whole row.
          The project's own page shows all of it. */}
      <span className="line-clamp-4">{p.summary}</span>
    </Card>
  );
}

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
  return (
    <div role="status">
      <span className="sr-only">Loading projects…</span>
      <ul aria-hidden="true" className={gridClass}>
        {[0, 1, 2].map((i) => (
          <li
            key={i}
            className="h-48 animate-pulse rounded-lg border border-line bg-line/40 motion-reduce:animate-none"
          />
        ))}
      </ul>
    </div>
  );
}
