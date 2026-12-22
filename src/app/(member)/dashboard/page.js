// W3D2-FE: /dashboard, a member's home after logging in. W3D2-FE built the
// page and the "Projects I lead" section. W4D2-FE adds "My tasks" and "My
// projects" (each links to the project's tasks page). W4D5-FE adds "My RSVPs".
//
// proxy.js sends visitors to /login first, but that's only a convenience: the
// section asks the database who is logged in (getProjectsILead) and which
// projects they really lead. Being an officer doesn't add projects here.
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Container from "@/components/Container";
import { ProjectStatus, PublishedBadge } from "@/components/projects/ProjectGrid";
import TaskTable from "@/components/tasks/TaskTable";
import { getMyProjects } from "@/lib/member-tasks";
import { getProjectsILead } from "@/lib/project-editor";
import { formatEventDate, formatEventTime } from "@/lib/calendar";
import { getMyRsvps } from "@/lib/rsvp";
import { getMyTasks } from "@/lib/tasks";

export const metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

// The heading shows at once; the parts that depend on who is logged in
// stream in behind Suspense (required with cacheComponents).
export default function DashboardPage() {
  return (
    <Container as="section" spacing="page">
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
  // Both reads use the id the database just confirmed (getProjectsILead).
  const [tasks, myProjects, rsvps] = await Promise.all([getMyTasks(user.id), getMyProjects(user.id), getMyRsvps(user.id)]);
  return (
    <>
      <p className="mt-4 max-w-xl text-muted">
        Welcome, <span className="font-medium text-foreground">{user.name}</span>.
      </p>

      <MyRsvps forms={rsvps} />
      <MyTasks tasks={tasks} viewerId={user.id} />
      <MyProjects projects={myProjects} />

      {/* The plan shows "Projects I lead" only to project leads, so
          everyone else sees nothing here (no "you lead nothing" note). */}
      {projects.length > 0 && <LeadProjects projects={projects} />}
    </>
  );
}

// W4D5-FE: RSVP forms for events that haven't ended (architecture's dashboard:
// "my upcoming RSVPs"). Each says whether I've answered, in words as well as colour.
function MyRsvps({ forms }) {
  return (
    <section aria-labelledby="my-rsvps-heading" className="mt-12">
      <h2 id="my-rsvps-heading" className="text-xl font-semibold tracking-tight">My RSVPs</h2>
      {forms.length === 0 ? (
        <p className="mt-2 max-w-xl text-sm text-muted">No upcoming events are asking for an RSVP right now.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
          {forms.map((form) => {
            const status = form.answered ? ["success", "Answered"] : form.isOpen ? ["danger", "Not answered"] : ["neutral", "Closed"];
            const action = form.isOpen ? (form.answered ? "Change answers" : "Answer") : "View";
            return (
              <li key={form.id} className="flex flex-wrap items-center justify-between gap-x-3 px-4 py-2">
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium break-words">{form.title}</span>
                    <Badge tone={status[0]}>{status[1]}</Badge>
                  </span>
                  <span className="mt-1 block text-sm text-muted break-words">
                    {form.event.title} · {formatEventDate(form.event.startsAt)}, {formatEventTime(form.event.startsAt)}
                  </span>
                </span>
                <Link
                  href={`/rsvp/${form.id}`}
                  aria-label={`${action}: ${form.title}`}
                  className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline underline-offset-4 hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {action}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

// W4D2-FE: tasks assigned to me on live projects I'm still on. The status
// dropdown saves straight away through PATCH /api/tasks/[id].
function MyTasks({ tasks, viewerId }) {
  return (
    <section aria-labelledby="my-tasks-heading" className="mt-12">
      <h2 id="my-tasks-heading" className="text-xl font-semibold tracking-tight">My tasks</h2>
      <p className="mt-2 max-w-xl text-sm text-muted">
        Soonest due first. Change a status with its dropdown; it saves straight away.
      </p>
      <TaskTable
        // Not "My tasks": the section already has that name, and screen readers
        // list both (W5D5-FE).
        caption="Tasks assigned to me"
        hideCaption
        id="my-tasks"
        tasks={tasks}
        viewerId={viewerId}
        showProject
        empty="No tasks are assigned to you right now."
      />
    </section>
  );
}

// W4D2-FE: every project I'm on, with a link to its tasks page (the
// architecture's dashboard lists "My projects"; members need a way in).
function MyProjects({ projects }) {
  return (
    <section aria-labelledby="my-projects-heading" className="mt-12">
      <h2 id="my-projects-heading" className="text-xl font-semibold tracking-tight">My projects</h2>
      {projects.length === 0 ? (
        <p className="mt-2 max-w-xl text-sm text-muted">
          You&apos;re not on a project yet. Officers add members to projects.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
          {projects.map((project) => (
            <li key={project.id} className="flex flex-wrap items-center justify-between gap-x-3 px-4 py-2">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-medium break-words">{project.title}</span>
                {project.projectRole === "lead" && <Badge tone="accent">Lead</Badge>}
              </span>
              <Link
                href={`/projects/${project.id}/tasks`}
                aria-label={`Tasks: ${project.title}`}
                className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline underline-offset-4 hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Tasks
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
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
                <PublishedBadge isPublic={project.isPublic} />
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
      <div className="h-5 w-72 max-w-full animate-pulse motion-reduce:animate-none rounded bg-line/60" />
      <div className="mt-12 grid gap-6 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="h-44 animate-pulse motion-reduce:animate-none rounded-lg border border-line bg-line/40" />
        ))}
      </div>
    </div>
  );
}
