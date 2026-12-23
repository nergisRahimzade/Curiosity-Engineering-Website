// The hand-drawn "Curiosity Engineering Website" title with its two gears, in the navbar.
// Not a plan task; Coby asked for it on 2026-12-23. The opening animation lands on it.
//
// title-frames.webp holds 8 drawings side by side, made from the last moments of the opening
// (src/lib/opening/). Showing them one after another makes the pen wobble and the gears turn.
// It moves for 5 seconds after a page load and while you point at it, then rests: movement that
// never stops is distracting, and accessibility rules (WCAG 2.2.2) ask for a way to stop it.
import Image from "next/image";
import frames from "./title-frames.webp";

// Where the letters sit inside one drawing (the gears stick out past them), as a share of its
// height. OpeningAnimation.js uses these to land exactly on top.
export const LETTERS_TOP = 0.1165;
export const LETTERS_LEFT = 0.0549;
export const LETTERS_HEIGHT = 0.7376;

export default function SiteTitle() {
  return (
    <span data-site-title className="site-title block h-16 w-[71px] overflow-hidden">
      {/* unoptimized: the file is already the right size, for sharp screens too. */}
      <Image
        src={frames}
        alt="Curiosity Engineering Website"
        unoptimized
        loading="eager"
        className="h-16 w-[568px] max-w-none"
      />
    </span>
  );
}
