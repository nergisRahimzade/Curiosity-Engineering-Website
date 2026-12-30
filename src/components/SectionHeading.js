// The heading of a section: light Geist in the heading colour, with room for one small drawing beside it.
// The rules behind it are in docs/style-guide.md.
//
//   <SectionHeading id="events">Next events</SectionHeading>
//   <SectionHeading sketch={<HeadingSketch name="helmet" />}>Next events</SectionHeading>
export default function SectionHeading({ id, sketch, className = "", children }) {
  return (
    <div className={`mb-8 flex items-center gap-4 ${className}`}>
      <h2 id={id} className="text-[clamp(1.75rem,4vw,2.25rem)] leading-tight font-light tracking-tight text-heading">
        {children}
      </h2>
      {sketch}
    </div>
  );
}
