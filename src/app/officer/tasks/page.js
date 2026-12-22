// W4D1-FE: /officer/tasks, the officer task assignment page (architecture, "Pages
// and routes": "Create and assign tasks"). Pick a project, see its tasks, add a
// task, or edit, reassign or delete one.
//
// proxy.js sends visitors and members away first, but that's only convenience:
// getOfficerTasks() asks the database whether this person is an officer right
// now before reading anything, and the API checks every save again.
//
// URL: ?project=<id> picks the project, &edit=<task id> opens a task,
// &deleted=1 says a delete just worked. Plain links and a GET form, so the
// page works and can be bookmarked before any JavaScript loads.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Badge from "@/components/Badge";
import BackLink from "@/components/BackLink";
import Button from "@/components/Button";
import Container from "@/components/Container";
import LoadingState from "@/components/LoadingState";
import EmptyState from "@/components/EmptyState";
import JumpLink, { JumpTarget } from "@/components/JumpLink";
import FormField from "@/components/FormField";
import Table from "@/components/Table";
// Status colours are shared with the member task pages (W4D2-FE).
import { TASK_STATUS_TONES } from "@/lib/task-validation";
import { formatActivityDate } from "@/components/activities/ActivityList";
import { OfficerDenied } from "@/components/officer/ContentPage";
import TaskForm from "@/components/officer/TaskForm";
import { getOfficerTasks } from "@/lib/officer-tasks";
import { parseProjectId } from "@/lib/projects";

export const metadata = { title: "Manage tasks", robots: { index: false, follow: false } };

export default function TasksPage({ searchParams }) {
  return (
    <Container as="section" spacing="page">
      <BackLink href="/officer">Officer home</BackLink>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">Tasks</h1>
      {/* Everything that depends on who's asking streams in (cacheComponents). */}
      <Suspense fallback={<LoadingState label="Loading tasks…" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function Content({ searchParams }) {
  const query = await searchParams;
  const chosen = typeof query.project === "string" ? query.project : "";
  const result = await getOfficerTasks(parseProjectId(chosen));
  if (result.status === 401) redirect("/login");
  if (result.status === 403) return <OfficerDenied />;

  const { projects, project, members, tasks } = result;
  return (
    <>
      <p className="mt-4 max-w-prose text-muted">
        Choose a project to see its tasks, add new ones and assign them to people on the project.
      </p>
      <ProjectPicker projects={projects} chosen={project ? String(project.id) : ""} />
      {project
        ? <ProjectTasks project={project} members={members} tasks={tasks} query={query} />
        : <NoProject projects={projects} chosen={chosen} />}
    </>
  );
}

// A plain GET form: choosing a project is just a link with ?project=, so it also
// works without JavaScript and keeps the browser's Back button useful.
function ProjectPicker({ projects, chosen }) {
  if (!projects.length) return null;
  return (
    <form action="/officer/tasks" className="mt-8 flex flex-wrap items-end gap-3 border-b border-line pb-8">
      <FormField as="select" label="Project" name="project" defaultValue={chosen} key={chosen} className="w-full max-w-sm">
        <option value="" disabled>Choose a project</option>
        {projects.map((p) => <option key={p.id} value={p.id}>{p.title}{p.isPublic ? "" : " (private)"}</option>)}
      </FormField>
      <Button type="submit" variant="secondary">Show tasks</Button>
    </form>
  );
}

function NoProject({ projects, chosen }) {
  if (!projects.length) {
    return (
      <EmptyState
        title="No active projects yet"
        className="mt-8"
        action={<Button href="/officer/projects">Manage projects</Button>}
      >
        Tasks belong to a project. Add a project first.
      </EmptyState>
    );
  }
  // A ?project= that doesn't match an active project (typo, deleted or archived).
  if (chosen) {
    return (
      <div className="mt-8">
        <h2 className="text-xl font-semibold tracking-tight">Project not found</h2>
        <p className="mt-3 text-muted">This link is invalid, or the project was archived. Choose another project above.</p>
      </div>
    );
  }
  return null;
}

function ProjectTasks({ project, members, tasks, query }) {
  const editing = query.edit !== undefined;
  const editId = typeof query.edit === "string" ? parseProjectId(query.edit) : null;
  const task = editing ? tasks.find((row) => row.id === editId) : undefined;
  const base = `/officer/tasks?project=${project.id}`;

  return (
    <>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight break-words">{project.title}</h2>
        <JumpLink button href={`${base}#editor`}>Add task</JumpLink>
      </div>
      {/* W5D5-FE: always here, even empty: screen readers only announce text that
          appears inside a status line they already know about. */}
      <p role="status" className="mt-3 text-sm font-medium text-success">{query.deleted === "1" ? "Task deleted." : ""}</p>

      <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Table
          caption={`Tasks for ${project.title}`}
          hideCaption
          id="project-tasks"
          // self-start: the table keeps its own height instead of stretching to the form's.
          className="self-start"
          rows={tasks}
          rowHeader="title"
          empty="No tasks yet. Add the first one using the form."
          columns={[
            {
              key: "title", header: "Task",
              render: (row) => (
                <JumpLink
                  href={`${base}&edit=${row.id}#editor`}
                  prefetch={false}
                  aria-current={row.id === editId ? "true" : undefined}
                  className="inline-block py-1 break-words text-accent underline underline-offset-4 hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-current:font-semibold"
                >{row.title}</JumpLink>
              ),
            },
            { key: "assignee", header: "Assigned to", render: (row) => row.assignee?.name ?? <span className="text-muted">Not assigned</span> },
            { key: "status", header: "Status", render: (row) => <Badge tone={TASK_STATUS_TONES[row.status]}>{row.statusLabel}</Badge> },
            { key: "dueDate", header: "Due", render: (row) => (row.dueDate ? <time dateTime={row.dueDate} className="whitespace-nowrap">{formatActivityDate(row.dueDate)}</time> : <span className="text-muted">None</span>) },
          ]}
        />

        {/* W5D3-FE: on phones the form is below the table, so the task links jump to it. */}
        <JumpTarget id="editor">
          {editing && !task ? (
            <section>
              <h2 className="text-xl font-semibold tracking-tight">Task not found</h2>
              <p className="mt-3 text-muted">This link is invalid, or the task was deleted. Choose another task or add a new one.</p>
            </section>
          ) : (
            // key: switching task or project starts a fresh form instead of keeping old typed text.
            <TaskForm key={`${project.id}-${task?.id ?? "new"}`} projectId={project.id} task={task} members={members} />
          )}
        </JumpTarget>
      </div>
    </>
  );
}
