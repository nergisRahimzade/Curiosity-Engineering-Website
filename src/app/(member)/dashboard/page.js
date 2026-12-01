// W3D2-FE: /dashboard, a member's home after logging in. This task builds a
// minimal page and the "Projects I lead" section only. My projects, my tasks
// and RSVPs come in later tasks (W4D2-FE onward).
//
// proxy.js sends visitors to /login first, but that's only a convenience: the
// section asks the database who is logged in (getProjectsILead) and which
// projects they really lead. Being an officer doesn't add projects here.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Container from "@/components/Container";
import { ProjectStatus } from "@/components/projects/ProjectGrid";
import { getProjectsILead } from "@/lib/project-editor";

export const metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

// The heading shows at once; the parts that depend on who is logged in
// stream in behind Suspense (required with cacheComponents).
export default function DashboardPage() {
  return (
    <Container as="section" className="py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </Container>
  );
}

async function DashboardContent() {
  const result = await getProjectsILead();
  // requireUser only refuses with 401 (not logged in, or the account is gone).
  if (result.status) redirect("/login");

  const { user, projects } = result;
  return (
    <>
      <p className="mt-4 max-w-xl text-muted">
        Welcome, <span className="font-medium text-foreground">{user.name}</span>. Your
        projects, tasks and RSVPs will show here in a later update.
      </p>

      {projects.length > 0 ? (
        <LeadProjects projects={projects} />
      ) : (
        // The plan shows "Projects I lead" only to project leads.
        <p className="mt-10 max-w-xl text-sm text-muted">
          You don&apos;t lead any projects right now. When an officer makes you a
          project lead, the project shows up here so you can edit it.
        </p>
      )}
    </>
  );
}

function LeadProjects({ projects }) {
  return (
    <section aria-labelledby="lead-heading" className="mt-12">
      <h2 id="lead-heading" className="text-xl font-semibold tracking-tight">
        Projects I lead
      </h2>
      <p className="mt-2 max-w-xl text-sm text-muted">
        Edit each project&apos;s public information and its private overview.
        Unpublished projects are only visible to their leads and officers.
      </p>
      <ul className="mt-6 grid gap-6 sm:grid-cols-2">
        {projects.map((project) => (
          <li key={project.id}>
            <Card
              title={project.title}
              eyebrow={project.dateLabel || undefined}
              footer={
                // aria-label names the project for screen readers. It starts with
                // the visible words, so voice control ("click Edit project") works.
                // (A hidden sr-only span made Chrome read "Edit project : Title".)
                <Button
                  href={`/projects/${project.id}/overview`}
                  variant="secondary"
                  size="sm"
                  aria-label={`Edit project: ${project.title}`}
                >
                  Edit project
                </Button>
              }
            >
              <div className="flex flex-wrap gap-2">
                {project.statusLabel && <ProjectStatus label={project.statusLabel} />}
                {project.isPublic ? (
                  <Badge tone="success">Published</Badge>
                ) : (
                  <Badge>Not published</Badge>
                )}
              </div>
              {project.summary && <p className="mt-3 line-clamp-3">{project.summary}</p>}
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mt-4" aria-busy="true">
      <p role="status" className="sr-only">
        Loading your dashboard…
      </p>
      <div className="h-5 w-72 max-w-full animate-pulse rounded bg-line/60" />
      <div className="mt-12 grid gap-6 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="h-44 animate-pulse rounded-lg border border-line bg-line/40" />
        ))}
      </div>
    </div>
  );
}
