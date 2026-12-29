"use client";

// The big hand-drawn "Curiosity Engineering Website" title in the Home page's banner.
// Not a plan task; Coby asked for it on 2026-12-23. The opening animation lands on it.
//
// It's drawn on a canvas in the palette's colours, so it follows dark and light mode. Until that's
// ready (or without JavaScript) a flat version of the same drawing shows, from title-mask.webp.
//
// It moves for 5 seconds and while you point at it, then rests: movement that never stops is
// distracting, and accessibility rules (WCAG 2.2.2) ask for a way to stop it.
import { useEffect, useRef } from "react";
import { BOX, OPENING_OVER, titleColors } from "@/lib/opening/placement";
import { THEME_CHANGED } from "@/lib/theme";

const MOVES_FOR = 5; // seconds
const LANDED = 2.4; // seconds into the drawing at which the opening hands over

export default function BannerTitle() {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let createTitle;
    let draw;
    let frame;
    let time = LANDED;
    let gone = false;

    // Also runs again when the box changes size or the colours change.
    function setUp() {
      if (!createTitle || gone) return;
      const width = box.clientWidth;
      const height = box.clientHeight;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      draw = createTitle(canvas, {
        width,
        height,
        letters: { x: BOX.x * width, y: BOX.y * width, w: BOX.w * width },
        colors: titleColors(),
      });
      draw(time);
      box.dataset.drawn = "";
    }

    function move(seconds) {
      cancelAnimationFrame(frame);
      if (still.matches || !draw) return;
      const from = time;
      let start;
      let last = 0;
      function step(now) {
        start ??= now;
        const passed = (now - start) / 1000;
        // 12 drawings a second is the hand-drawn look, and less work for the device.
        if (passed - last >= 1 / 12) {
          last = passed;
          time = from + passed;
          draw(time);
        }
        if (passed < seconds) frame = requestAnimationFrame(step);
      }
      frame = requestAnimationFrame(step);
    }

    const moveForAWhile = () => move(MOVES_FOR);
    const moveOn = () => move(Infinity);
    const rest = () => cancelAnimationFrame(frame);

    import("@/lib/opening/title")
      .then((title) => {
        createTitle = title.createTitle;
        setUp();
        // While the opening covers the page, wait for it.
        if (!document.querySelector("#opening[data-playing]")) moveForAWhile();
      })
      .catch(() => {}); // the flat version stays

    const resized = new ResizeObserver(setUp);
    resized.observe(box);
    window.addEventListener(OPENING_OVER, moveForAWhile);
    window.addEventListener(THEME_CHANGED, setUp);
    box.addEventListener("pointerenter", moveOn);
    box.addEventListener("pointerleave", rest);
    return () => {
      gone = true;
      rest();
      resized.disconnect();
      window.removeEventListener(OPENING_OVER, moveForAWhile);
      window.removeEventListener(THEME_CHANGED, setUp);
      box.removeEventListener("pointerenter", moveOn);
      box.removeEventListener("pointerleave", rest);
    };
  }, []);

  return (
    <h1>
      <span className="sr-only">Curiosity Engineering Website</span>
      {/* The negative margin lines the letters up with the page's left edge; the gear sticks out. */}
      <span
        ref={boxRef}
        aria-hidden="true"
        data-banner-title
        style={{ aspectRatio: `1 / ${BOX.height}` }}
        className="banner-title relative -ml-3 block w-64 sm:w-80 lg:w-104"
      >
        <canvas ref={canvasRef} className="absolute inset-0" />
      </span>
    </h1>
  );
}
