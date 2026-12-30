// A card with a picture on top and a small footer: the title and one or two lines of details, always visible.
// Home's projects, activities and events all use it. The rules behind it are in docs/style-guide.md.
//
//   <PictureCard href="/projects/3" picture={<ActivityPhoto … />} title="Robot arm">Since Oct 2026. Lifts a mug.</PictureCard>
//
// `picture` is a photo that fills its box (ActivityPhoto) or a <LineDrawing>. The title's link stretches over the whole card, so a screen reader hears
// the title once. `reload` opens the link as a full page load (see the events on Home for why).
import Link from "next/link";

const linkClass = "outline-none after:absolute after:inset-0 after:content-['']";

export default function PictureCard({ href, picture, title, titleAs: Title = "h3", reload = false, children }) {
  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-lg border border-line bg-raised transition-colors hover:border-foreground motion-reduce:transition-none has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent">
      <div className="aspect-[16/10] overflow-hidden border-b border-line">
        {picture}
      </div>
      <div className="px-4 pt-3 pb-3.5 text-[0.8125rem] leading-normal text-muted [overflow-wrap:anywhere]">
        <Title className="text-[0.9375rem] font-semibold text-foreground">
          {reload ? (
            <a href={href} className={linkClass}>{title}</a>
          ) : (
            <Link href={href} className={linkClass}>{title}</Link>
          )}
        </Title>
        {/* Two lines at most, so one long description doesn't stretch its whole row. */}
        <div className="line-clamp-2">{children}</div>
      </div>
    </article>
  );
}

// Three cards in a row on a computer, one on a phone.
export function PictureCards({ children }) {
  return <ul className="grid gap-6 sm:grid-cols-3">{children}</ul>;
}

// Grey blocks in the same layout, shown while the cards load.
export function PictureCardsSkeleton({ label }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="grid gap-6 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="animate-pulse rounded-lg border border-line bg-raised motion-reduce:animate-none">
            <div className="aspect-[16/10] border-b border-line" />
            <div className="h-21" />
          </div>
        ))}
      </div>
    </div>
  );
}
