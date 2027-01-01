"use client";

// One of three small hand-drawn sketches that loop while something loads: a rocket landing, a turning mask, or a
// hand being tinkered on. Not a plan task; Coby drew them and asked for them on 2026-12-31.
//
// It fills its box and doesn't decide when to appear: LoadingState.js and PageLoading.js do. Until the drawing is
// ready (on a first visit our JavaScript may still be on its way) the label shows as text. After that the label is
// for screen readers only.
import { useEffect, useRef } from "react";
import { WAIT } from "@/lib/loading/page-change";

export default function LoadingSketch({ label, wait = WAIT }) {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mounted = performance.now();
    let frame;
    let gone = false;

    import("@/lib/loading/sketches")
      .then(({ STILL, drawSketch, joinSketch, poseAt }) => {
        if (gone) return;
        const sketch = joinSketch(mounted, wait * 1000);
        let lastPose = -1;
        function step(now) {
          const time = still.matches ? STILL[sketch.name] : (now - sketch.began) / 1000;
          const pose = poseAt(time);
          // Only when there's a new pose: 12 times a second, to spare slow devices.
          if (pose !== lastPose) drawSketch(canvas, sketch.name, time);
          lastPose = pose;
          sketch.drawn = Math.max(sketch.drawn, now);
          box.dataset.drawn = "";
          frame = requestAnimationFrame(step);
        }
        frame = requestAnimationFrame(step);
      })
      .catch(() => {}); // the text stays

    return () => {
      gone = true;
      cancelAnimationFrame(frame);
    };
  }, [wait]);

  return (
    <div ref={boxRef} role="status" className="group relative grid h-full min-h-60 place-items-center text-muted">
      <span className="group-data-drawn:sr-only">{label}</span>
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
    </div>
  );
}
