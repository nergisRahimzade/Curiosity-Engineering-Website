"use client";

// The opening animation on the Home page: a blueprint sheet where the title is built,
// then its words move into the Home page's banner (BannerTitle.js) and the page is revealed from the top.
// Not a plan task; Coby asked for it on 2026-12-23. The drawing itself is in src/lib/opening/.
//
// It plays once per visit (per browser tab), and never for people who ask their device
// for less motion. Any click or key press skips it.
import { useEffect, useRef } from "react";
import { FLIGHT, HOLD, OPENING_OVER, titleColors } from "@/lib/opening/placement";

// Runs while the page is still loading, before anything is painted, so the Home page never
// flashes up before the blueprint sheet covers it (Next.js guide, "Preventing Flash").
// The timer removes the sheet if the rest of our JavaScript never arrives.
const coverPage = `try {
  if (!sessionStorage.getItem("openingPlayed") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    sessionStorage.setItem("openingPlayed", "yes");
    var opening = document.getElementById("opening");
    opening.dataset.playing = "waiting";
    setTimeout(function () {
      if (opening.dataset.playing === "waiting") delete opening.dataset.playing;
    }, 4000);
  }
} catch (error) {}`;

export default function OpeningAnimation() {
  const coverRef = useRef(null);
  const sheetRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const cover = coverRef.current;
    const sheet = sheetRef.current;
    const canvas = canvasRef.current;
    // Not covered: already played, reduced motion, or the visitor came from another page.
    if (cover.dataset.playing === undefined) return;

    const bannerTitle = document.querySelector("[data-banner-title]");
    let frame;
    let stopped = false;

    function stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", finish);
      window.removeEventListener("keydown", finish);
      window.removeEventListener("resize", finishIfTurned);
      if (bannerTitle) bannerTitle.style.opacity = "";
    }

    function finish() {
      stop();
      delete cover.dataset.playing;
      window.dispatchEvent(new Event(OPENING_OVER));
    }

    // Turning a phone changes the width. Its address bar sliding away only changes the height.
    const startWidth = window.innerWidth;
    function finishIfTurned() {
      if (window.innerWidth !== startWidth) finish();
    }

    // The page-coloured sheet opens from the top, with a soft edge: first the header and the banner, then the
    // rest of the page. The banner's own title stays hidden until this one lands on it, so there are never two.
    function reveal(progress) {
      const edge = -30 + 130 * progress * progress;
      const opening = `linear-gradient(transparent ${edge}%, black ${edge + 30}%)`;
      sheet.style.maskImage = opening;
      sheet.style.webkitMaskImage = opening;
      bannerTitle.style.opacity = 0;
    }

    async function play() {
      // Loaded only when it's going to play, so other visits don't download it.
      const [{ ASPECT, END, createTitle }, { wordPlaces }] = await Promise.all([
        import("@/lib/opening/title"),
        import("@/lib/opening/banner"),
      ]);
      if (stopped) return;
      const width = window.innerWidth;
      const height = window.innerHeight;
      // Sharp screens get a canvas with more pixels, so its size on the page is set separately.
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      // The title sits in the middle of the screen, small enough to leave room for the gears.
      const w = Math.min(width * 0.8, 640, (height * 0.6) / ASPECT);
      const letters = { x: (width - w) / 2, y: (height - w * ASPECT) / 2, w };
      const title = createTitle(canvas, { width, height, letters, colors: titleColors() });

      // Moves each word from the middle of the screen (progress 0) to its own place in the banner (1).
      function fly(time, progress) {
        const box = bannerTitle.getBoundingClientRect();
        const places = wordPlaces(box.width, box.height).map(({ x, top, w }) => ({
          x: box.left + x,
          top: box.top + top,
          w,
        }));
        title.land(time, places, progress * progress * (3 - 2 * progress));
        reveal(progress);
      }

      let start;

      function draw(now) {
        start ??= now;
        const time = (now - start) / 1000;
        const progress = (time - END - HOLD) / FLIGHT;
        if (progress >= 1 || (progress > 0 && !bannerTitle)) return finish();
        try {
          if (progress > 0) fly(time, progress);
          else title.draw(Math.max(0, time));
        } catch (error) {
          // A broken animation must never keep people out of the site.
          console.error("Opening animation stopped:", error);
          return finish();
        }
        if (cover.dataset.playing === "waiting") {
          // The canvas now draws the blue, with the page-coloured sheet ready underneath.
          cover.dataset.playing = "started";
          cover.style.backgroundColor = "transparent";
          sheet.style.opacity = 1;
        }
        frame = requestAnimationFrame(draw);
      }
      frame = requestAnimationFrame(draw);
    }

    window.addEventListener("pointerdown", finish);
    window.addEventListener("keydown", finish);
    window.addEventListener("resize", finishIfTurned);
    play().catch(finish);
    return stop;
  }, []);

  return (
    <>
      {/* Blue until the first frame is drawn, then the canvas and the page-coloured sheet take over. */}
      <div
        id="opening"
        ref={coverRef}
        aria-hidden="true"
        suppressHydrationWarning
        className="fixed inset-0 z-50 hidden overflow-hidden bg-blueprint data-playing:block"
      >
        <div ref={sheetRef} className="absolute inset-0 bg-background opacity-0" />
        <canvas ref={canvasRef} className="absolute left-0 top-0" />
      </div>
      {/* The browser only runs this on a full page load. "text/plain" stops React warning about
          it when the visitor comes from another page of the site. */}
      <script
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: coverPage }}
      />
    </>
  );
}
