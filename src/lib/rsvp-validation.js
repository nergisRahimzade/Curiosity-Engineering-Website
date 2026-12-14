// W4D4-BE: RSVP form rules (Zod), shared by the RSVP forms API and the W4D5-FE
// form builder. Browser-safe: only Zod, no database.
// W4D5-BE: adds the answer rules for RSVP responses (bottom of the file).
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

// --- Answers (W4D5-BE) -------------------------------------------------------------
//
// PUT /api/rsvp/[formId]/response sends { answers: [...] }: one answer per
// question, in question order (rsvp_responses.answers is stored that way).
// Each answer is a string, or null for "left blank". The W4D5-FE fill page
// uses the same rules, so a member sees the API's messages before sending.

export const MAX_ANSWER_LENGTH = 2000;

// Step 1, before the form is loaded: the body has the right shape.
export const responseBodySchema = z.object({
  answers: z.array(z.string().max(MAX_ANSWER_LENGTH, `Keep answers under ${MAX_ANSWER_LENGTH} characters.`).nullable()).max(30),
}).strict();

// A blank answer ("" or only spaces) is stored as null, so "not answered"
// looks the same whichever way it was sent.
const blankToNull = (value) => (typeof value === "string" && value.trim() === "" ? null : value);

function answerSchema(question) {
  const base = question.type === "choice"
    ? z.string().nullable().transform(blankToNull)
      .refine((value) => value === null || question.options.includes(value), "Pick one of the options.")
    : z.string().max(MAX_ANSWER_LENGTH, `Keep answers under ${MAX_ANSWER_LENGTH} characters.`).nullable()
      .transform((value) => blankToNull(value)?.trim() ?? null);
  return question.required ? base.refine((value) => value !== null, "Answer this question.") : base;
}

// Step 2, with the form's stored questions: exactly one answer per question,
// required ones answered, choice answers one of the options. Errors point at
// ["answers", index], so a page can put each message under its question.
export function answersSchemaFor(questions) {
  return z.object({
    answers: z.array(z.string().nullable()).length(questions.length, "Answer every question on the form, in order.")
      .pipe(z.tuple(questions.map(answerSchema))),
  }).strict();
}
