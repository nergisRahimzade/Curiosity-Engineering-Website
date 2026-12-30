// The officers on Home: a round photo, the name and the position. On a computer, pointing at a photo or reaching it
// with the keyboard shows a short bio (the `officer-bio` rules in globals.css). Phones can't point, so there it's
// always visible. Esc hides it again (OfficerItem.js). The list itself is still made up: see src/lib/officers.js.
import OfficerItem from "@/components/home/OfficerItem";
import { officers } from "@/lib/officers";

export default function OfficerList() {
  return (
    <ul className="grid gap-10 sm:grid-cols-3 sm:gap-6">
      {officers.map(({ id, name, position, photo, bio }) => (
        <OfficerItem key={id} className="relative text-center">
          {/* A button, so the keyboard can reach it. The bio is its description, so a screen reader reads it out. */}
          <button
            type="button"
            aria-label={`About ${name}, ${position}`}
            aria-describedby={`officer-${id}-bio`}
            className="officer-photo mx-auto block size-40 overflow-hidden rounded-full border border-line bg-raised transition-colors focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent motion-reduce:transition-none"
          >
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element -- private photos come from our own API, unoptimized
              <img src={photo} alt="" className="size-full object-cover" />
            ) : (
              <svg aria-hidden="true" viewBox="0 0 160 160" className="size-full fill-none stroke-muted stroke-[1.6]">
                <circle cx="80" cy="64" r="25" />
                <path d="M30 150Q34 104 80 104T130 150" />
              </svg>
            )}
          </button>
          <h3 className="mt-4 font-semibold">{name}</h3>
          <p className="text-sm text-muted">{position}</p>
          <p id={`officer-${id}-bio`} className="officer-bio mx-auto mt-3 max-w-68 text-sm text-muted">
            {bio}
          </p>
        </OfficerItem>
      ))}
    </ul>
  );
}
