// W4D2-FE: A list of tasks for members: the project tasks page and "My tasks"
// on the dashboard. Tasks assigned to the viewer get a status dropdown; everyone
// else's show the status as a badge (only officers and the assignee may change it).
//
//   <TaskTable caption="My tasks" tasks={tasks} viewerId={user.id} showProject />
import Link from "next/link";
import Badge from "@/components/Badge";
import Table from "@/components/Table";
import { formatActivityDate } from "@/components/activities/ActivityList";
import TaskStatusSelect from "@/components/tasks/TaskStatusSelect";
import { TASK_STATUS_TONES } from "@/lib/task-validation";

const linkClass = "text-accent underline underline-offset-4 hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default function TaskTable({ caption, hideCaption = false, id, tasks, viewerId, showProject = false, showAssignee = false, empty }) {
  const columns = [
    {
      key: "title", header: "Task",
      render: (row) => (
        <>
          <span className="break-words">{row.title}</span>
          {row.description && <span className="mt-1 block max-w-prose whitespace-pre-line font-normal text-muted">{row.description}</span>}
        </>
      ),
    },
    showProject && {
      key: "project", header: "Project",
      render: (row) => <Link href={`/projects/${row.project.id}/tasks`} className={linkClass}>{row.project.title}</Link>,
    },
    showAssignee && {
      key: "assignee", header: "Assigned to",
      render: (row) => (row.assignee?.id === viewerId ? "You" : row.assignee?.name ?? <span className="text-muted">Not assigned</span>),
    },
    {
      key: "status", header: "Status",
      render: (row) =>
        row.assignee?.id === viewerId ? (
          <TaskStatusSelect taskId={row.id} taskTitle={row.title} status={row.status} />
        ) : (
          <Badge tone={TASK_STATUS_TONES[row.status]}>{row.statusLabel}</Badge>
        ),
    },
    {
      key: "dueDate", header: "Due",
      render: (row) => (row.dueDate
        ? <time dateTime={row.dueDate} className="whitespace-nowrap">{formatActivityDate(row.dueDate)}</time>
        : <span className="text-muted">None</span>),
    },
  ].filter(Boolean);

  return (
    <Table caption={caption} hideCaption={hideCaption} id={id} rows={tasks} rowHeader="title" columns={columns} empty={empty} className="mt-6" />
  );
}
