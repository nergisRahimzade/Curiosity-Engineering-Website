"use client";

// The moving, hand-drawn letters, on a canvas: Home's title (home/BannerTitle.js) and the titles of the other pages
// (PageTitle.js, which passes `text`). What's inside (or the CSS) shows until the drawing is ready.
//
// It keeps moving by itself; Coby decided that on 2026-12-29. It rests while it's off screen, and stays still
// for people who ask their device for less motion. Accessibility rules (WCAG 2.2.2) also ask for a way to stop
// movement that never ends; Coby decided on 2026-12-30 to leave that out.
import { useEffect, useRef } from "react";
import { OPENING_OVER, titleColors } from "@/lib/opening/placement";
import { THEME_CHANGED } from "@/lib/theme";

const LANDED = 2.4; // seconds into the drawing at which the opening hands over

export default function DrawnCanvas({ text, children, className, ...box }) {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let create;
    let draw;
    let frame;
    let time = LANDED;
    let onScreen = false;
    let gone = false;

    // Also runs again when the box changes size or the colours change.
    function setUp() {
      if (!create || gone) return;
      draw = create(canvas, {
        text,
        width: box.clientWidth,
        height: box.clientHeight,
        colors: titleColors(),
      });
      draw(time);
      box.dataset.drawn = "";
    }

    // Starts or stops the movement, whenever something changes that decides about it.
    function moveOrRest() {
      cancelAnimationFrame(frame);
      const covered = document.querySelector("#opening[data-playing]");
      if (!draw || !onScreen || still.matches || covered) return;
      let last;
      function step(now) {
        last ??= now;
        // 12 drawings a second is the hand-drawn look, and less work for the device.
        if (now - last >= 1000 / 12) {
          // At most 0.2 seconds at a time, so it doesn't jump after the tab was in the background.
          time += Math.min(0.2, (now - last) / 1000);
          last = now;
          draw(time);
        }
        frame = requestAnimationFrame(step);
      }
      frame = requestAnimationFrame(step);
    }

    // Two separate files, so a page only downloads the letters it needs.
    const loading = text
      ? import("@/lib/opening/page-title").then((title) => title.createPageTitle)
      : import("@/lib/opening/banner").then((banner) => banner.createBannerTitle);
    loading
      .then((loaded) => {
        create = loaded;
        setUp();
        moveOrRest();
      })
      .catch(() => {}); // the flat version stays

    const resized = new ResizeObserver(setUp);
    resized.observe(box);
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      moveOrRest();
    });
    seen.observe(box);
    window.addEventListener(OPENING_OVER, moveOrRest);
    window.addEventListener(THEME_CHANGED, setUp);
    still.addEventListener("change", moveOrRest);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      resized.disconnect();
      seen.disconnect();
      window.removeEventListener(OPENING_OVER, moveOrRest);
      window.removeEventListener(THEME_CHANGED, setUp);
      still.removeEventListener("change", moveOrRest);
    };
  }, [text]);

  return (
    <span ref={boxRef} aria-hidden="true" className={className} {...box}>
      {children}
      {/* Larger than the box by EDGE (banner.js) on every side: the pen lines stick out a little. */}
      <canvas ref={canvasRef} className="absolute -top-3.5 -left-3.5 max-w-none" />
    </span>
  );
}
