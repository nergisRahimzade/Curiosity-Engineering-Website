// W4D2-FE: /projects/[id]/tasks, the member tasks page (architecture, "Pages and
// routes": "Tasks for a project I'm on (view and update my own status)").
// People on the project and officers see every task; the status of a task
// assigned to me has a dropdown. Officers create and assign tasks on /officer/tasks.
//
// Security: proxy.js only sends visitors to /login. The real check is
// getProjectTasks(), which asks the database whether this user is on the
// project (or an officer) BEFORE reading the tasks. Status saves go through
// PATCH /api/tasks/[id], which checks again.
//
// It lives outside (public)/, like /projects/[id]/overview, so it doesn't pick
// up the public project page's loading and "not found" screens.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import Button from "@/components/Button";
import Container from "@/components/Container";
import TaskTable from "@/components/tasks/TaskTable";
import { getProjectTasks } from "@/lib/member-tasks";
import { parseProjectId } from "@/lib/projects";

// One title for every project, so a private project's name never shows in the
// tab or history. Never indexed.
export const metadata = {
  title: "Project tasks",
  robots: { index: false, follow: false },
};

export default function ProjectTasksPage({ params }) {
  return (
    <Container as="section" spacing="page">
      <BackLink href="/dashboard">Dashboard</BackLink>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">Project tasks</h1>
      <Suspense fallback={<TasksSkeleton />}>
        <Tasks params={params} />
      </Suspense>
    </Container>
  );
}

async function Tasks({ params }) {
  const { id } = await params;
  const projectId = parseProjectId(id);
  if (!projectId) return <Unavailable kind="missing" />;

  const result = await getProjectTasks(projectId);
  if (result.status === 401) redirect("/login");
  if (result.status === 403) return <Unavailable kind="denied" />;
  if (result.status === 404) return <Unavailable kind="missing" />;

  const { viewer, project, tasks } = result;
  const hasMine = tasks.some((task) => task.assignee?.id === viewer.id);
  return (
    <>
      <p className="mt-4 text-lg font-medium break-words">{project.title}</p>
      {tasks.length > 0 && <p className="mt-2 max-w-2xl text-sm text-muted">
        {hasMine
          ? "Tasks assigned to you have a status dropdown. A change saves straight away."
          : "None of these tasks are assigned to you. Officers assign tasks."}
      </p>}
      <TaskTable
        caption={`Tasks for ${project.title}`}
        hideCaption
        id="project-tasks"
        tasks={tasks}
        viewerId={viewer.id}
        showAssignee
        empty="This project has no tasks yet."
      />
    </>
  );
}

// Denied and missing say nothing about the project, not even its name.
function Unavailable({ kind }) {
  const denied = kind === "denied";
  return (
    <div className="mt-6">
      <h2 className="text-xl font-semibold tracking-tight">
        {denied ? "You're not on this project" : "Project not found"}
      </h2>
      <p className="mt-2 text-muted">
        {denied
          ? "Only the people on this project and the club officers can see its tasks. If you should be on it, ask an officer."
          : "This project doesn't exist, or it was archived."}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button href="/dashboard">Go to your dashboard</Button>
        <Button href="/projects" variant="secondary">See all projects</Button>
      </div>
    </div>
  );
}

function TasksSkeleton() {
  return (
    <div className="mt-6" aria-busy="true">
      <p role="status" className="sr-only">Loading tasks…</p>
      <div className="h-6 w-2/3 animate-pulse motion-reduce:animate-none rounded bg-line/60" />
      <div className="mt-8 h-48 animate-pulse motion-reduce:animate-none rounded-lg border border-line bg-line/40" />
    </div>
  );
}
