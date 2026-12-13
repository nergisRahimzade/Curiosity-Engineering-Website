// W4D2-BE: "My tasks" for the signed-in user's dashboard: every task assigned to
// them on a project they're still on. Status changes go through PATCH /api/tasks/[id].
import { requireUser } from "@/lib/permissions";
import { getMyTasks, respond, taskFailure } from "@/lib/tasks";

// GET /api/me/tasks → 200 { tasks }, each with its project's { id, title }.
export async function GET() {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  try {
    return respond({ tasks: await getMyTasks(auth.user.id) });
  } catch (error) { return taskFailure(error); }
}
