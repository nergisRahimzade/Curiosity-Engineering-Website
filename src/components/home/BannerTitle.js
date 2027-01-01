// The big hand-drawn "Curiosity Engineering" title in the Home page's banner. The opening animation lands on it.
// Not a plan task; Coby asked for it on 2026-12-23. Until it's drawn (or without JavaScript) a flat version of the
// same letters shows (`banner-title` in globals.css).
import DrawnCanvas from "@/components/DrawnCanvas";

export default function BannerTitle() {
  return (
    <h1>
      <span className="sr-only">Curiosity Engineering</span>
      <DrawnCanvas data-banner-title="" className="banner-title relative block w-full" />
    </h1>
  );
}
