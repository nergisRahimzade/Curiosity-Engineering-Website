// W4D4-BE: RSVP form rules (Zod), shared by the RSVP forms API and the W4D5-FE
// form builder. Browser-safe: only Zod, no database.
//
// Questions are stored as JSON in rsvp_forms.questions (architecture, "Notes"):
//   [{ "label": "Will you attend?", "type": "choice", "options": ["Going", "Not going"], "required": true },
//    { "label": "Dietary needs?", "type": "text" }]
// Two kinds of question (Nergis, Dec 13, 2026):
//   - "text":   a free-text answer
//   - "choice": pick exactly one option (radio buttons in a fieldset on the fill page)
// "required" is optional and means false when left out, so the seeded form stays valid.
import { z } from "zod";

export const QUESTION_TYPE_LABELS = { text: "Text answer", choice: "Pick one option" };
export const QUESTION_TYPES = Object.keys(QUESTION_TYPE_LABELS);

const MAX_INT_ID = 2147483647;
const label = z.string().trim().min(1, "Write the question.").max(200);

const textQuestion = z.object({
  label,
  type: z.literal("text"),
  required: z.boolean().optional(),
}).strict();

const choiceQuestion = z.object({
  label,
  type: z.literal("choice"),
  options: z.array(z.string().trim().min(1, "Options can't be empty.").max(100))
    .min(2, "Give at least two options.")
    .max(20, "Use at most 20 options.")
    // Two identical options couldn't be told apart in the answers.
    .refine((options) => new Set(options).size === options.length, "Each option must be different."),
  required: z.boolean().optional(),
}).strict();

export const questionSchema = z.discriminatedUnion("type", [textQuestion, choiceQuestion]);
export const questionsSchema = z.array(questionSchema)
  .min(1, "Add at least one question.")
  .max(30, "Use at most 30 questions.");

// null = the form never closes. Times carry their offset, like event times.
const closesAt = z.iso.datetime({ offset: true, message: "Use a date and time with a time zone, e.g. 2027-01-12T18:00:00-08:00." }).nullable();

const fields = z.object({
  title: z.string().trim().min(1, "Add a title.").max(200),
  questions: questionsSchema,
  closesAt,
});

// POST /api/rsvp. An event has at most one form (eventId is unique in the schema).
export const createFormSchema = fields.extend({
  eventId: z.number().int().min(1).max(MAX_INT_ID),
  closesAt: closesAt.default(null),
}).strict();

// PATCH /api/rsvp/[formId]: only the fields that change. A form never moves to
// another event. Questions are refused once anyone has answered (the API checks),
// because answers are stored in question order.
export const updateFormSchema = fields.partial().strict().refine(
  (value) => Object.keys(value).length > 0, "Send at least one form field.",
);
