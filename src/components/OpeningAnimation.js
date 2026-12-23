"use client";

// The opening animation on the Home page: a blueprint sheet where the title is built,
// then the title shrinks onto the same title in the navbar (SiteTitle.js) and the page appears.
// Not a plan task; Coby asked for it on 2026-12-23. The drawing itself is in src/lib/opening/.
//
// It plays once per visit (per browser tab), and never for people who ask their device
// for less motion. Any click or key press skips it.
import { useEffect, useRef } from "react";
import { LETTERS_HEIGHT, LETTERS_LEFT, LETTERS_TOP } from "@/components/SiteTitle";

const HOLD = 0.12; // seconds the finished title waits before it moves
const FLIGHT = 0.65; // seconds it takes to reach the navbar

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

    const navTitle = document.querySelector("[data-site-title]");
    let frame;
    let stopped = false;

    function stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", finish);
      window.removeEventListener("keydown", finish);
      window.removeEventListener("resize", finishIfTurned);
      if (navTitle) navTitle.style.opacity = "";
    }

    function finish() {
      stop();
      delete cover.dataset.playing;
    }

    // Turning a phone changes the width. Its address bar sliding away only changes the height.
    const startWidth = window.innerWidth;
    function finishIfTurned() {
      if (window.innerWidth !== startWidth) finish();
    }

    // Moves the title from the middle of the screen (progress 0) to the navbar (1).
    function fly(progress, box) {
      const target = navTitle.getBoundingClientRect();
      const endLeft = target.left + target.height * LETTERS_LEFT;
      const endTop = target.top + target.height * LETTERS_TOP;
      const endScale = (target.height * LETTERS_HEIGHT) / box.h;

      const eased = progress * progress * (3 - 2 * progress);
      // Shrinking by the same share each moment looks steadier than by the same number of pixels.
      const scale = Math.pow(endScale, eased);
      const path = (1 - scale) / (1 - endScale);
      const left = box.x + (endLeft - box.x) * path;
      const top = box.y + (endTop - box.y) * path;
      canvas.style.transform = `translate(${left - box.x * scale}px, ${top - box.y * scale}px) scale(${scale})`;

      // The page waits until the title is out of the way. The navbar's own title stays hidden
      // until this one lands on it, so there are never two.
      sheet.style.opacity = Math.min(1, (1 - progress) / 0.5);
      navTitle.style.opacity = 0;
    }

    async function play() {
      // Loaded only when it's going to play, so other visits don't download it.
      const { END, drawTitle, setUpTitle } = await import("@/lib/opening/title");
      if (stopped) return;
      const box = setUpTitle(canvas);
      // Sharp screens get a canvas with more pixels, so its size on the page is set separately.
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      let start;

      function draw(now) {
        start ??= now;
        const time = (now - start) / 1000;
        const progress = (time - END - HOLD) / FLIGHT;
        if (progress >= 1 || (progress > 0 && !navTitle)) return finish();
        try {
          drawTitle(Math.max(0, time));
          if (progress > 0) fly(progress, box);
        } catch (error) {
          // A broken animation must never keep people out of the site.
          console.error("Opening animation stopped:", error);
          return finish();
        }
        if (cover.dataset.playing === "waiting") {
          // The canvas now draws the blue, with the white sheet ready underneath.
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
      {/* Blue until the first frame is drawn, then the canvas and the white sheet take over.
          #1f4b82 is the same blueprint blue as PAPER in src/lib/opening/title.js. */}
      <div
        id="opening"
        ref={coverRef}
        aria-hidden="true"
        suppressHydrationWarning
        className="fixed inset-0 z-50 hidden overflow-hidden bg-[#1f4b82] data-playing:block"
      >
        <div ref={sheetRef} className="absolute inset-0 bg-background opacity-0" />
        <canvas ref={canvasRef} className="absolute left-0 top-0 origin-top-left" />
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
