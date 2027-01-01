// Centers content and gives every page the same side padding.
// The navbar, footer and pages all use this, so changing the site width
// is a one-line change here.
//
//   <Container>…</Container>                  → 1024px wide (default)
//   <Container size="narrow">…</Container>    → 672px, for forms and long text
//   <Container size="form">…</Container>      → 448px, for a short form under a centred title
//   <Container as="section" className="mt-8"> → any element, extra classes
//
// W5D3-FE: `spacing` is the space above and below a page, kept here so every
// page starts at the same height and phones get less empty space.
//   spacing="page"    → a normal page
//   spacing="message" → a short page: "not found", "couldn't load"

const sizes = {
  form: "max-w-md",
  narrow: "max-w-2xl",
  default: "max-w-5xl",
};

const spacings = {
  page: "py-10 sm:py-16",
  message: "py-16 sm:py-24",
};

export default function Container({
  as: Tag = "div",
  size = "default",
  spacing,
  className = "",
  children,
  ...props
}) {
  return (
    <Tag
      className={`mx-auto w-full px-6 ${sizes[size] ?? sizes.default} ${spacings[spacing] ?? ""} ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
