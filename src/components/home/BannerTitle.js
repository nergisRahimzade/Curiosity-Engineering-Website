"use client";

// The big hand-drawn "Curiosity Engineering Website" title in the Home page's banner.
// Not a plan task; Coby asked for it on 2026-12-23. The opening animation lands on it.
//
// It's drawn on a canvas in the palette's colours, so it follows dark and light mode. Until that's
// ready (or without JavaScript) a flat version of the same letters shows (`banner-title` in globals.css).
//
// It keeps moving by itself; Coby decided that on 2026-12-29. It rests while it's off screen, and stays still
// for people who ask their device for less motion. Accessibility rules (WCAG 2.2.2) also ask for a way to stop
// movement that never ends; that open question is in docs/handoffs/home-redesign.md.
import { useEffect, useRef } from "react";
import { OPENING_OVER, titleColors } from "@/lib/opening/placement";
import { THEME_CHANGED } from "@/lib/theme";

const LANDED = 2.4; // seconds into the drawing at which the opening hands over

export default function BannerTitle() {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let createBannerTitle;
    let draw;
    let frame;
    let time = LANDED;
    let onScreen = false;
    let gone = false;

    // Also runs again when the box changes size or the colours change.
    function setUp() {
      if (!createBannerTitle || gone) return;
      draw = createBannerTitle(canvas, {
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

    import("@/lib/opening/banner")
      .then((banner) => {
        createBannerTitle = banner.createBannerTitle;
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
  }, []);

  return (
    <h1>
      <span className="sr-only">Curiosity Engineering Website</span>
      <span ref={boxRef} aria-hidden="true" data-banner-title className="banner-title relative block w-full">
        {/* Larger than the box by EDGE (banner.js) on every side: the pen lines stick out a little. */}
        <canvas ref={canvasRef} className="absolute -top-3.5 -left-3.5 max-w-none" />
      </span>
    </h1>
  );
}
