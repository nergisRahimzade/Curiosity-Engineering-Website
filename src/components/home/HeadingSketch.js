"use client";

// The small drawing next to a section heading on Home, so you can tell what the section is about at a glance.
// Not a plan task; Coby asked for them on 2026-12-23 and drew the originals. The outlines are in sketches.js.
//
// It pops up when it comes into view (the `sketch-pop` rules in globals.css), and is simply there for people
// who ask their device for less motion.
import { useEffect, useId, useRef } from "react";
import { OPENING_OVER } from "@/lib/opening/placement";
import { SKETCHES } from "./sketches";

const PEN = { line: 2.5, loose: 0.9, shift: "2.2 -1.6", hatch: 1 };

export default function HeadingSketch({ name }) {
  const ref = useRef(null);
  const id = useId(); // every drawing has its own hatching and glow
  const { view, shapes, ink = "var(--foreground)", pen = PEN } = SKETCHES[name];

  useEffect(() => {
    const sketch = ref.current;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        // While the opening animation covers the page, nobody would see it pop up.
        if (document.querySelector("#opening[data-playing]")) return;
        sketch.dataset.shown = "";
        seen.disconnect();
      },
      { threshold: 0.6 },
    );
    const look = () => {
      seen.unobserve(sketch);
      seen.observe(sketch);
    };
    look();
    window.addEventListener(OPENING_OVER, look);
    return () => {
      seen.disconnect();
      window.removeEventListener(OPENING_OVER, look);
    };
  }, []);

  return (
    <svg ref={ref} aria-hidden="true" viewBox={view} className="heading-sketch h-16 w-auto shrink-0 overflow-visible">
      <defs>
        {/* The slanted pen strokes inside the title's letters. */}
        <pattern
          id={`${id}-hatch`}
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform={`rotate(38) scale(${pen.hatch})`}
        >
          <path d="M2 -1V8" stroke="var(--background)" strokeWidth="1.1" opacity="0.5" />
        </pattern>
      </defs>
      {shapes.map(({ areas, lines, light }, i) => (
        <g key={i} className="sketch-pop" style={{ "--turn": i }}>
          {/* The LED shines from behind its shape; the helmet's eyes light up on top of it. */}
          {light && !light.areas && <Light {...light} id={`${id}-glow`} />}
          {areas.map(([colour, d]) => (
            <g key={d}>
              <path d={d} fill={colour} />
              <path d={d} fill={`url(#${id}-hatch)`} />
            </g>
          ))}
          {light?.areas && <Light {...light} id={`${id}-glow`} />}
          {/* Each line is gone over twice, the second time loosely, like the title. */}
          <g fill="none" stroke={ink} strokeLinecap="round" strokeLinejoin="round">
            {lines.map((d) => (
              <path key={d} d={d} strokeWidth={pen.line} />
            ))}
            {lines.map((d) => (
              <path key={d} d={d} strokeWidth={pen.loose} opacity="0.7" transform={`translate(${pen.shift})`} />
            ))}
          </g>
        </g>
      ))}
    </svg>
  );
}

function Light({ id, colour, glows, areas = [] }) {
  return (
    <g className="sketch-light">
      <radialGradient id={id}>
        <stop offset="0.2" stopColor={colour} stopOpacity="0.55" />
        <stop offset="1" stopColor={colour} stopOpacity="0" />
      </radialGradient>
      {glows.map((glow) => (
        <ellipse key={glow.cx} {...glow} fill={`url(#${id})`} />
      ))}
      {areas.map(([fill, d]) => (
        <path key={d} d={d} fill={fill} />
      ))}
    </g>
  );
}
