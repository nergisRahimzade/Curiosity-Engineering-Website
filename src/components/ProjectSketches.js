"use client";

// The small drawings next to "Featured projects" on Home: a rocket, a mechanical hand, an LED and a
// motherboard, so you can tell what the section is about at a glance. Not a plan task; Coby asked for them
// on 2026-12-23 and drew the originals. The outlines below are traced from that sketch.
//
// They pop up one after another when they come into view (the `sketch-pop` rules in globals.css), and are
// simply there for people who ask their device for less motion.
import { useEffect, useRef } from "react";
import { OPENING_OVER } from "@/lib/opening/placement";

// Every drawing has areas to colour in ([colour, outline], back to front) and pen lines on top. The pen lines
// don't always meet and don't quite match the colour, as in the sketch. `glow` is the light of the LED.
const SKETCHES = [
  {
    name: "rocket",
    areas: [
      ["var(--spark)", "M414 196 463 193 459 230 446 233 440 231 421 250 409 233 402 242 401 206Z"],
      [
        "var(--accent)",
        "M370 83C392 99 412 113 426 132 438 148 447 160 447 175L424 175C416 180 404 178 395 178 383 164 377 142 374 122 371 108 372 96 370 83Z",
      ],
      [
        "var(--background)",
        "M396 129C389 130 390 138 395 141 404 149 415 141 412 136 409 131 403 130 396 129Z",
      ],
    ],
    lines: [
      "M370 83C392 99 412 113 426 132 438 148 447 160 447 175",
      "M371 84C371 108 372 122 377 143 382 164 390 175 396 178 411 179 418 179 424 174",
      "M389 100C391 108 387 113 380 115",
      "M399 131C396 126 388 129 390 135 393 141 402 147 408 143 417 139 411 133 405 131 402 130 400 131 399 131",
      "M416 196C432 194 448 193 461 194 463 204 457 216 459 230",
      "M459 230C455 234 451 229 445 235L440 231 421 250 409 233 402 242 402 210",
    ],
  },
  {
    name: "hand",
    areas: [
      [
        "var(--muted)",
        "M451 117 467 111 474 116 490 107 503 121 513 129C520 132 525 127 523 116 526 112 534 113 536 119 533 134 540 138 541 142 537 151 527 157 525 170L520 176 492 176 466 163C456 153 463 143 453 131Z",
      ],
      ["var(--muted)", "M443 67C437 70 438 80 441 80L457 82C452 75 449 65 443 67Z"],
      ["var(--muted)", "M450 86C443 89 443 100 450 101 455 101 461 97 460 95 457 91 455 85 450 86Z"],
      ["var(--muted)", "M471 58C463 57 460 65 461 70 462 77 468 80 471 78Z"],
      ["var(--muted)", "M470 82C465 84 466 92 471 96 477 100 479 92 477 87 475 82 473 81 470 82Z"],
      ["var(--muted)", "M485 57C478 56 476 68 480 78L488 91 492 74Z"],
      ["var(--muted)", "M492 47C485 48 486 60 492 71L504 70C498 60 501 47 492 47Z"],
      ["var(--muted)", "M495 78C503 74 507 80 505 92L510 105 499 100 492 89Z"],
      ["var(--muted)", "M490 92C480 96 482 105 490 106 497 105 499 99 490 92Z"],
      [
        "var(--accent)",
        "M485 128C475 129 472 138 477 142L488 147C495 145 500 140 499 136 496 132 491 127 485 128Z",
      ],
    ],
    lines: [
      "M457 82C450 80 443 82 440 79 437 70 443 63 448 70L457 82",
      "M460 96C456 86 450 83 446 91 441 100 453 104 460 96",
      "M471 58C463 55 459 66 461 71 463 78 468 81 471 78Z",
      "M470 82C464 84 467 93 471 96 477 100 479 92 477 87 475 82 473 81 470 82",
      "M489 92C482 80 476 74 479 65 481 58 486 54 489 62 492 72 495 72 490 80 493 90 499 95 499 102",
      "M488 60C486 48 492 44 498 49 501 56 497 62 504 71L492 72",
      "M492 80C500 74 507 78 505 86 503 95 506 100 510 105",
      "M489 91C480 97 482 104 489 107 498 104 498 99 489 91",
      "M466 162C455 154 465 146 458 138 453 130 451 128 451 117L467 111 474 116 490 107 497 117 503 121",
      "M513 128C519 134 527 128 524 121 520 112 534 112 536 119 533 134 540 138 541 142 538 151 527 157 525 170 523 180 507 175 492 176L482 171",
      "M482 130C474 129 470 141 479 144L488 147C495 145 501 140 499 136 496 131 487 125 480 130",
      "M510 134C502 141 501 149 505 157",
    ],
  },
  {
    name: "led",
    areas: [
      ["var(--led)", "M553 107C555 90 555 78 561 67 569 57 582 61 583 73L580 107 566 106Z"],
      ["#f4f1eb", "M577 67C573 69 573 75 577 76 581 75 581 68 577 67Z"],
    ],
    lines: [
      "M553 107C555 90 555 78 561 67 569 57 582 61 583 73 582 86 581 96 580 106",
      "M553 106C562 106 570 104 578 110",
      "M564 107C567 113 570 121 567 126L562 131",
      "M579 66C573 68 572 74 577 76",
    ],
    glow: { cx: 568, cy: 84, r: 34 },
  },
  {
    name: "motherboard",
    areas: [
      [
        "var(--blueprint)",
        "M480 194 596 166 601 163 606 204 603 212C590 219 560 218 540 222L489 225 487 214Z",
      ],
    ],
    // The thin traces are the one thing that isn't in Coby's sketch: they make it read as a circuit.
    thin: [
      "M505 201 509 215",
      "M513 200 527 197",
      "M532 196 531 212",
      "M540 194 553 191",
      "M560 191 554 209",
      "M567 189 584 184",
    ],
    lines: [
      "M480 190C481 206 488 214 488 225 510 225 528 226 545 222 565 219 585 217 600 215L610 205",
      "M488 193C500 186 520 185 540 179L596 166C602 158 591 150 586 157 585 161 590 162 592 165",
      "M602 163C604 178 604 192 607 205",
    ],
    dots: [
      [506, 201, 6.5, 4],
      [533, 195, 6, 4],
      [560, 190, 6.5, 5],
      [589, 183, 5.5, 3.8],
      [509, 217, 3.6, 3.4],
      [532, 214, 3.4, 3],
      [554, 210, 3.2, 2.8],
    ],
  },
];

export default function ProjectSketches({ className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const sketches = ref.current;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        // While the opening animation covers the page, nobody would see them pop up.
        if (document.querySelector("#opening[data-playing]")) return;
        sketches.dataset.shown = "";
        seen.disconnect();
      },
      { threshold: 0.6 },
    );
    const look = () => {
      seen.unobserve(sketches);
      seen.observe(sketches);
    };
    look();
    window.addEventListener(OPENING_OVER, look);
    return () => {
      seen.disconnect();
      window.removeEventListener(OPENING_OVER, look);
    };
  }, []);

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      viewBox="360 38 258 220"
      className={`project-sketches overflow-visible ${className}`}
    >
      <defs>
        {/* The slanted pen strokes inside the title's letters. */}
        <pattern
          id="sketch-hatch"
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(38)"
        >
          <path d="M2 -1V8" stroke="var(--background)" strokeWidth="1.1" opacity="0.5" />
        </pattern>
        <radialGradient id="sketch-glow">
          <stop offset="0.2" stopColor="var(--led)" stopOpacity="0.5" />
          <stop offset="1" stopColor="var(--led)" stopOpacity="0" />
        </radialGradient>
      </defs>
      {SKETCHES.map(({ name, areas, thin = [], lines, dots = [], glow }, i) => (
        <g key={name} className="sketch-pop" style={{ "--turn": i }}>
          {glow && <circle {...glow} fill="url(#sketch-glow)" className="sketch-light" />}
          {areas.map(([colour, d]) => (
            <g key={d}>
              <path d={d} fill={colour} />
              <path d={d} fill="url(#sketch-hatch)" />
            </g>
          ))}
          <g fill="none" stroke="var(--foreground)" strokeLinecap="round" strokeLinejoin="round">
            {thin.map((d) => (
              <path key={d} d={d} stroke="var(--spark)" strokeWidth="1.6" />
            ))}
            {/* Each line is gone over twice, the second time loosely, like the title. */}
            {lines.map((d) => (
              <path key={d} d={d} strokeWidth="2.5" />
            ))}
            {lines.map((d) => (
              <path key={d} d={d} strokeWidth="0.9" opacity="0.7" transform="translate(2.2 -1.6)" />
            ))}
          </g>
          {dots.map(([cx, cy, rx, ry]) => (
            <ellipse
              key={`${cx}-${cy}`}
              {...{ cx, cy, rx, ry }}
              fill="var(--foreground)"
              transform={`rotate(-12 ${cx} ${cy})`}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
