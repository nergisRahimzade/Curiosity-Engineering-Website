// W3D2-FE: /projects/[id]/overview, the lead side of a project (architecture,
// "Pages and routes"). Opened from "Projects I lead" on /dashboard. The
// project's lead or any officer edits the public info and the private
// overview (goals, plan, budget notes, risks) here.
//
// Security: proxy.js only sends visitors to /login for convenience. The real
// check is getProjectForEditing(), which asks the database whether this user
// is an officer or this project's lead BEFORE reading anything private.
// Saves go through the API routes, which check again.
//
// W3D3-FE: adds the "Photo" section (shared ImageUpload → POST
// /api/projects/[id]/image). It sits outside both forms and never reloads the
// page, so uploading a photo keeps any unsaved text in the forms.
//
// It lives outside (public)/ on purpose, as in the plan's folder layout, so it
// doesn't pick up the public project page's loading and "not found" screens.
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import Button from "@/components/Button";
import Container from "@/components/Container";
import ImageUpload from "@/components/ImageUpload";
import { ProjectStatus, PublishedBadge } from "@/components/projects/ProjectGrid";
import { getProjectForEditing } from "@/lib/project-editor";
import { parseProjectId } from "@/lib/projects";
import OverviewForm from "./OverviewForm";
import ProjectInfoForm from "./ProjectInfoForm";

// The same title for every project and every outcome, so the tab, history
// and metadata never show a private project's name. Never indexed.
export const metadata = {
  title: "Edit project",
  robots: { index: false, follow: false },
};

// The heading and back link show at once. Everything that depends on who is
// logged in streams in behind Suspense (required with cacheComponents).
export default function ProjectOverviewPage({ params }) {
  return (
    <Container as="section" size="narrow" spacing="page">
      <BackLink href="/dashboard">Dashboard</BackLink>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">Edit project</h1>
      <Suspense fallback={<EditorSkeleton />}>
        <Editor params={params} />
      </Suspense>
    </Container>
  );
}

async function Editor({ params }) {
  const { id } = await params;
  const projectId = parseProjectId(id);
  // "abc", "0", "1.5": no database read needed.
  if (!projectId) return <Unavailable kind="missing" />;

  const result = await getProjectForEditing(projectId);
  if (result.status === 401) redirect("/login");
  if (result.status === 403) return <Unavailable kind="denied" />;
  if (result.status === 404) return <Unavailable kind="missing" />;

  const { project, hasOverview, overview } = result;
  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="text-lg font-medium">{project.title}</p>
        {project.statusLabel && <ProjectStatus label={project.statusLabel} />}
        <PublishedBadge isPublic={project.isPublic} />
      </div>
      <p className="mt-3 text-sm text-muted">
        {project.isPublic ? (
          <>
            Anyone can see the public information on the{" "}
            <Link
              href={`/projects/${project.id}`}
              className="font-medium text-accent underline underline-offset-4 hover:text-accent-hover"
            >
              public project page
            </Link>
            .
          </>
        ) : (
          "This project isn't published yet, so only its leads and officers can see it."
        )}{" "}
        Publishing and archiving can&apos;t be changed on the site yet.
      </p>

      <section aria-labelledby="photo-heading" className="mt-12 border-t border-line pt-10">
        <h2 id="photo-heading" className="text-xl font-semibold tracking-tight">
          Photo
        </h2>
        <p className="mt-2 text-sm text-muted">
          Shown on the projects pages once the project is published. It&apos;s uploaded as soon
          as you press Upload photo, separately from the forms below.
        </p>
        <div className="mt-6">
          <ImageUpload
            uploadUrl={`/api/projects/${project.id}/image`}
            currentImageUrl={project.imageUrl}
            imageAlt={`Photo of the ${project.title} project`}
            recordName="project"
            deniedText="You no longer have permission to edit this project, so the photo wasn't uploaded. Ask an officer if you think this is a mistake."
          />
        </div>
      </section>

      <section aria-labelledby="public-info-heading" className="mt-12 border-t border-line pt-10">
        <h2 id="public-info-heading" className="text-xl font-semibold tracking-tight">
          Public information
        </h2>
        <p className="mt-2 text-sm text-muted">
          Shown on the projects pages once the project is published.
        </p>
        <ProjectInfoForm project={project} />
      </section>

      <section aria-labelledby="overview-heading" className="mt-12 border-t border-line pt-10">
        <h2 id="overview-heading" className="text-xl font-semibold tracking-tight">
          Private overview
        </h2>
        <p className="mt-2 text-sm text-muted">
          Only this project&apos;s leads and the club officers can see this section.
          {hasOverview ? "" : " Nothing has been saved here yet."}
        </p>
        <OverviewForm projectId={Number(project.id)} overview={overview} />
      </section>
    </>
  );
}

// Denied and missing say nothing about the project itself, not even its name.
function Unavailable({ kind }) {
  const denied = kind === "denied";
  return (
    <div className="mt-6">
      <h2 className="text-xl font-semibold tracking-tight">
        {denied ? "You can't edit this project" : "Project not found"}
      </h2>
      <p className="mt-2 text-muted">
        {denied
          ? "Only the club officers and this project's leads can open this page. If you should be a lead, ask an officer."
          : "This project doesn't exist, or it was archived."}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button href="/dashboard">Go to your dashboard</Button>
        <Button href="/projects" variant="secondary">
          See all projects
        </Button>
      </div>
    </div>
  );
}

function EditorSkeleton() {
  return (
    <div className="mt-6" aria-busy="true">
      <p role="status" className="sr-only">
        Loading project…
      </p>
      <div className="h-6 w-2/3 animate-pulse motion-reduce:animate-none rounded bg-line/60" />
      <div className="mt-12 space-y-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-11 animate-pulse motion-reduce:animate-none rounded-md bg-line/40" />
        ))}
      </div>
    </div>
  );
}
