// W4D5-FE: Responses to one RSVP form, for officers on /officer/rsvp/[formId]
// (architecture, "/officer/rsvp": "Create forms, view responses").
// A count per option for each choice question ("Going: 12"), then every
// response in a table with one column per question. Read-only: members change
// their own answers on /rsvp/[formId].
import Table from "@/components/Table";
import { formatEventDate, formatEventTime } from "@/lib/calendar";

const NO_ANSWER = "No answer";

// For each choice question: [{ option, count }], plus "No answer" when someone skipped it.
function tally(question, index, responses) {
  const counts = new Map(question.options.map((option) => [option, 0]));
  let blank = 0;
  for (const response of responses) {
    const answer = response.answers[index];
    if (counts.has(answer)) counts.set(answer, counts.get(answer) + 1);
    else blank += 1;
  }
  const rows = [...counts].map(([option, count]) => ({ option, count }));
  return blank ? [...rows, { option: NO_ANSWER, count: blank }] : rows;
}

export default function RsvpResponses({ form, responses }) {
  const choices = form.questions.map((question, index) => ({ question, index })).filter(({ question }) => question.type === "choice");
  const columns = [
    { key: "name", header: "Name", render: (row) => row.user.name },
    ...form.questions.map((question, index) => ({
      key: `q${index}`,
      header: question.label,
      render: (row) => row.answers[index] ?? <span className="text-muted">{NO_ANSWER}</span>,
    })),
    {
      key: "createdAt", header: "First answered",
      render: (row) => <time dateTime={row.createdAt}>{formatEventDate(row.createdAt)}, {formatEventTime(row.createdAt)}</time>,
    },
  ];

  return (
    <section aria-labelledby="responses-heading" className="mt-16 border-t border-line pt-10">
      <h2 id="responses-heading" className="text-xl font-semibold tracking-tight">Responses</h2>
      <p className="mt-2 text-sm text-muted">
        {responses.length === 1 ? "1 person has answered." : `${responses.length} people have answered.`}
        {" "}Members can change their answers until the form closes.
      </p>

      {responses.length > 0 && choices.length > 0 && (
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {choices.map(({ question, index }) => (
            <div key={index} className="rounded-lg border border-line p-4">
              <h3 className="font-medium break-words">{question.label}</h3>
              <dl className="mt-3 space-y-1 text-sm">
                {tally(question, index, responses).map(({ option, count }) => (
                  <div key={option} className="flex justify-between gap-4">
                    <dt className="break-words">{option}</dt>
                    <dd className="tabular-nums font-medium">{count}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      )}

      <Table
        caption="Every response"
        className="mt-8"
        columns={columns}
        rows={responses}
        rowHeader="name"
        empty="Nobody has answered yet."
      />
    </section>
  );
}
