// W3D5-FE: Shared activity rules, safe for both browser forms and the API.
import { z } from "zod";

export const activitySchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(10000),
  date: z.iso.date(),
}).strict();
export const activityUpdateSchema = activitySchema.partial().refine(
  (value) => Object.keys(value).length > 0, "Send at least one field.",
);
