import Button from "@/components/Button";
import Card from "@/components/Card";
import Container from "@/components/Container";
import LineDrawing from "@/components/LineDrawing";
import PictureCard, { PictureCards } from "@/components/PictureCard";
import SectionHeading from "@/components/SectionHeading";
import Badge from "@/components/Badge";
import FormField from "@/components/FormField";
import EmptyState from "@/components/EmptyState";
import LoadingState from "@/components/LoadingState";
import Table from "@/components/Table";
import BackLink from "@/components/BackLink";
import ImageUploadDemo from "./ImageUploadDemo";
import ModalDemo from "./ModalDemo";

// Internal reference page: every shared component and color on one screen.
// Not linked from the navbar or footer and hidden from search engines.
// Use it to check the style guide and to review new components.

export const metadata = {
  title: "Style guide",
  robots: { index: false, follow: false },
};

const colors = [
  { token: "foreground", use: "Text, headings" },
  { token: "background", use: "Page background" },
  { token: "raised", use: "Cards, menus, dialogs" },
  { token: "heading", use: "Section headings" },
  { token: "accent", use: "Links, the drawn title, focus rings" },
  { token: "spark", use: "Main buttons" },
  { token: "wood", use: "Decoration (never text)" },
  { token: "muted", use: "Secondary text" },
  { token: "line", use: "Borders, dividers" },
  { token: "danger", use: "Errors, overdue (with text)" },
  { token: "success", use: "Paid, done (with text)" },
];

// W2D1-FE: sample rows for the Table demo. Money is in cents, as the plan stores it.
const sampleExpenses = [
  { id: 1, date: "Nov 3", item: "Arduino kits", amountCents: 8400, status: "Paid" },
  { id: 2, date: "Nov 10", item: "Snacks for workshop", amountCents: 2450, status: "Paid" },
  { id: 3, date: "Nov 18", item: "3D printer filament", amountCents: 3999, status: "Overdue" },
];

const formatCents = (cents) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

const expenseColumns = [
  { key: "date", header: "Date" },
  { key: "item", header: "Item" },
  { key: "amount", header: "Amount", align: "right", render: (row) => formatCents(row.amountCents) },
  {
    key: "status",
    header: "Status",
    render: (row) => (
      <Badge tone={row.status === "Paid" ? "success" : "danger"}>{row.status}</Badge>
    ),
  },
];

const sampleProjects = [
  {
    id: "solar-tracker",
    title: "Solar panel tracker",
    date: "Spring 2026",
    description: "A panel that turns to follow the sun, built from an Arduino and two servos.",
    team: "Ana, Lee, Sam",
  },
  {
    id: "water-rocket",
    title: "Water bottle rocket",
    date: "Fall 2025",
    description: "Pressurized launches to test fin shapes.",
    team: "Priya, Jon",
  },
  {
    id: "weather-station",
    title: "Campus weather station",
    date: "Fall 2025",
    description:
      "Temperature, humidity and wind readings posted every ten minutes. A longer description shows that cards in a row stay the same height.",
    team: "Maya, Theo, Kai, Rin",
  },
];

function Section({ title, children }) {
  return (
    <section className="border-t border-line py-12">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function StyleguidePage() {
  return (
    <Container spacing="page">
      <h1 className="text-3xl font-semibold tracking-tight">Style guide</h1>
      <p className="mt-4 max-w-xl text-muted">
        Shared components and colors. Change colors in{" "}
        <code className="text-foreground">src/app/globals.css</code>.
      </p>

      <div className="mt-12">
        <Section title="Colors">
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {colors.map(({ token, use }) => (
              <li key={token}>
                <div
                  className="h-16 rounded-md border border-line"
                  style={{ background: `var(--${token})` }}
                />
                <p className="mt-2 text-sm font-medium">{token}</p>
                <p className="text-xs text-muted">{use}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Type">
          <p className="text-3xl font-semibold tracking-tight">Page heading</p>
          <p className="mt-3 text-lg font-semibold tracking-tight">Section heading</p>
          <p className="mt-3">Body text for descriptions and paragraphs.</p>
          <p className="mt-3 text-sm text-muted">Secondary text for dates and details.</p>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button size="sm">Small primary</Button>
            <Button size="sm" variant="secondary">
              Small secondary
            </Button>
            <Button href="/register">Link button</Button>
          </div>
        </Section>

        <Section title="Cards">
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sampleProjects.map((p) => (
              <li key={p.id}>
                <Card
                  href="/projects"
                  media={<div className="h-full w-full" aria-hidden="true" />}
                  eyebrow={p.date}
                  title={p.title}
                  footer={`Team: ${p.team}`}
                >
                  {p.description}
                </Card>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted">Without a link or image:</p>
          <div className="mt-3 max-w-sm">
            <Card title="Next general meeting" eyebrow="Thu, Dec 3 · 5 pm">
              Room 204, Engineering Building.
            </Card>
          </div>
        </Section>

        {/* The parts of the redesigned Home, for every public page: docs/style-guide.md */}
        <Section title="Section heading and picture cards">
          <SectionHeading>Next events</SectionHeading>
          <PictureCards>
            {[
              ["chip", "Solar panel tracker", "Since Oct 2026. A panel that turns to follow the sun."],
              ["talk", "General meeting", "Thu, Dec 3, 5:00 PM. Room 204."],
              ["cup", "Robotics challenge", "Sat, Jan 23, 9:00 AM. Competition."],
            ].map(([drawing, title, details]) => (
              <li key={drawing}>
                <PictureCard href="/projects" title={title} picture={<LineDrawing name={drawing} />}>
                  {details}
                </PictureCard>
              </li>
            ))}
          </PictureCards>
        </Section>

        <Section title="Badges">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Member</Badge>
            <Badge tone="accent">Officer</Badge>
            <Badge tone="success">Paid</Badge>
            <Badge tone="danger">Overdue</Badge>
          </div>
        </Section>

        <Section title="Form fields">
          <div className="max-w-md space-y-5">
            <FormField label="Name" name="name" autoComplete="name" required />
            <FormField
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              required
              defaultValue="ana@"
              error="Enter a valid email address."
            />
            <FormField
              label="Password"
              name="password"
              type="password"
              autoComplete="new-password"
              hint="At least 12 characters."
            />
            <FormField as="select" label="Event type" name="type" defaultValue="workshop">
              <option value="meeting">Meeting</option>
              <option value="workshop">Workshop</option>
              <option value="social">Social</option>
              <option value="competition">Competition</option>
            </FormField>
            <FormField as="textarea" label="Notes" name="notes" rows={3} />
          </div>
        </Section>

        {/* W5D4-FE: error screens use ErrorState, which only shows inside error.js. */}
        <Section title="Loading and empty">
          <LoadingState label="Loading example…" rows={2} className="" />
          <EmptyState title="No projects yet" titleAs="h3" className="mt-8">
            Say why it&apos;s empty, or what to do next.
          </EmptyState>
        </Section>

        {/* W5D3-FE */}
        <Section title="Back link">
          <BackLink href="/projects">All projects</BackLink>
        </Section>

        <Section title="Table">
          <Table
            caption="Expenses this term"
            columns={expenseColumns}
            rows={sampleExpenses}
            rowHeader="item"
          />
          <p className="mt-6 text-sm text-muted">Empty:</p>
          <Table
            className="mt-3"
            caption="Attendees"
            columns={[
              { key: "name", header: "Name" },
              { key: "status", header: "Status" },
            ]}
            rows={[]}
            empty="No one has checked in yet."
          />
        </Section>

        <Section title="Modal">
          <ModalDemo />
        </Section>

        {/* W3D3-FE */}
        <Section title="Image upload">
          <ImageUploadDemo />
        </Section>

        <Section title="Container widths">
          <div className="space-y-3">
            <div className="rounded-md bg-raised py-3 text-center text-xs text-muted">
              default · max-w-5xl (1024px)
            </div>
            <Container size="narrow" className="px-0!">
              <div className="rounded-md bg-raised py-3 text-center text-xs text-muted">
                narrow · max-w-2xl (672px)
              </div>
            </Container>
          </div>
        </Section>
      </div>
    </Container>
  );
}
