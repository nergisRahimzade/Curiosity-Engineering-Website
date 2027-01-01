// The opening animation: "Curiosity Engineering" built from the bottom up out of blueprint lines.
// Not a plan task; Coby asked for it on 2026-12-23. Call createTitle() once, then draw(seconds) every frame, and land() at the end.
// The letter shapes are outlines of Big Shoulders Display Black (SIL Open Font License), so no font has to load.
import LINES from "./glyphs.json";
import { gearLines, gears, solidGear, turn } from "./gears";
import { clamp, clearRound, grow, hash, measure, scratch, size, sketch, trace, wob } from "./pen";
import { LETTER, along, lines } from "./strokes";

const WORDS = ["CURIOSITY", "ENGINEERING"];

/* The finished title takes its colours from the site's palette (globals.css), so it follows dark and light
   mode. `colors` holds four hex colours: background, foreground, accent and blueprint. */
const mix = (a, b, share) =>
  "#" +
  [1, 3, 5]
    .map((i) => {
      const [x, y] = [a, b].map((hex) => parseInt(hex.slice(i, i + 2), 16));
      return Math.round(x + (y - x) * share)
        .toString(16)
        .padStart(2, "0");
    })
    .join("");
const brightness = (hex) =>
  [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0);
export function pageLook({ background, foreground, accent }) {
  const [dark, light] = [background, foreground].sort((a, b) => brightness(a) - brightness(b));
  return {
    line: accent,
    face: accent,
    ink: foreground,
    loose: foreground,
    hatch: mix(accent, background, 0.55),
    gearDark: mix(accent, dark, 0.45),
    gearLight: mix(accent, light, 0.7),
    gearHatch: mix(accent, dark, 0.25),
  };
}

/* While it's being built, the title is white on the blueprint sheet. */
function sheetLook({ blueprint }) {
  return {
    bg: blueprint,
    line: "#ffffff",
    face: "#ffffff",
    ink: mix(blueprint, "#000000", 0.45),
    loose: "#ffffff",
    hatch: mix(blueprint, "#ffffff", 0.35),
    gearDark: mix(blueprint, "#ffffff", 0.15),
    gearLight: mix(blueprint, "#ffffff", 0.8),
    gearHatch: mix(blueprint, "#000000", 0.1),
  };
}

/* Timeline in seconds. Order in each list: top line, bottom line. */
export const END = 1.47;
const ROOTS = 0.3; // trunks climb from the bottom edge and branch out to the first line
const DRAW = [0.68, 0.3],
  DRAW_DUR = 0.3; // branches run through the letters
const HOP = 0.07; // branches cross the gap to the next line up
const SET = [0.99, 0.62],
  SET_DUR = 0.16; // lines thicken until the letters are solid
const GEARS = [
  { link: 0.93, draw: 1.0, set: 1.17 },
  { link: 0, draw: 0.28, set: 0.52 },
]; // top left, bottom right
const GEAR_LINK = [0.07, 0.28],
  GEAR_DRAW = [0.18, 0.25],
  GEAR_SET = 0.1;
const LIFT = 1.08,
  LIFT_DUR = 0.39; // white turns to blue, from the bottom up
const STEP = 12; // the building moves in steps, 12 a second, like Present
const PEN = 8; // the pen lines are redrawn 8 times a second, like Present

/* ---------- the title ----------
   Two lines set to one width, stacked like the floors of a building. */
export const GAP = 0.062;
export const ASPECT = LINES.reduce((s, l) => s + 1 / l.w, 0) + GAP * (LINES.length - 1); // height / width
function lockup(x, y, w) {
  let top = y;
  const rows = LINES.map((l) => {
    const h = w / l.w,
      base = top + h;
    top = base + GAP * w;
    return {
      h,
      top: base - h,
      base,
      glyphs: l.g.map((cs) => cs.map((ct) => ct.map(([u, v]) => [x + u * h, base + v * h]))),
    };
  });
  return { x, y, w, h: w * ASPECT, rows };
}

/* Gets a title ready on one canvas and returns { draw, land }. `width` and `height` are the canvas's size on
   the page, `letters` says where the words go ({ x, y, w }), and `colors` is explained at pageLook(). */
export function createTitle(canvas, { width: W, height: H, letters: place, colors }) {
  const ctx = canvas.getContext("2d");
  const PAGE = pageLook(colors);
  const SHEET = sheetLook(colors);
  let S; // where every line, letter and gear goes, worked out once by setUp()
  let shown = -1; // the last step drawn

  /* Trunks rise from the bottom edge. Each one runs straight up into a letter, and sends branches
   out to its neighbours: up, off at an angle, up again. Far branches leave the trunk first. */
  function roots(ends, base) {
    const span = H - base,
      count = W < 700 ? 2 : 3,
      out = [];
    for (let g = 0; g < count; g++) {
      const group = ends.filter((_, i) => Math.floor((i * count) / ends.length) === g),
        at = Math.floor(group.length / 2) - (g % 2 && group.length > 3 ? 1 : 0),
        trunk = group[at];
      const begin = hash(g, trunk.x) * 0.1,
        end = ROOTS - hash(g, 7) * 0.05,
        time = (y) => begin + ((H - y) / (H - trunk.y)) * (end - begin);
      out.push(
        measure(
          [
            [trunk.x, H + 10],
            [trunk.x, trunk.y],
          ],
          begin,
          end - begin,
        ),
      );
      [-1, 1].forEach((side) => {
        const kids = group.filter((_, i) => (side < 0 ? i < at : i > at));
        if (side < 0) kids.reverse();
        let from = { x: trunk.x, lo: H - span * 0.06, hi: base + span * 0.12 }; // where the next branch may leave
        kids.forEach((e, i) => {
          const dx = Math.abs(e.x - from.x),
            far = kids.length - i,
            rise = Math.min(dx * (0.62 + hash(e.x, g) * 0.3), span * 0.34);
          const leave = clamp(
              base + span * (0.8 - 0.17 * far - 0.12 * hash(g, i + side)),
              base + rise + span * 0.14,
              from.lo,
            ),
            turn = leave - rise;
          out.push(
            measure(
              [
                [from.x, leave],
                [e.x, turn],
                [e.x, e.y],
              ],
              time(leave),
              Math.max(0.05, (ROOTS - time(leave)) * (0.65 + hash(e.x, 3) * 0.35)),
            ),
          );
          // every second branch grows from the last one, not from the trunk
          if (i % 2 === 0 && turn - base > span * 0.42) from = { x: e.x, lo: turn - span * 0.04 };
        });
      });
    }
    return out;
  }

  /* Works out every line before the first frame.  */
  function setUp() {
    size(ctx, W, H);
    const L = lockup(place.x, place.y, place.w),
      rows = [];
    for (let i = LINES.length - 1; i >= 0; i--) {
      const r = L.rows[i],
        parts = [],
        tops = [],
        ends = [];
      LINES[i].g.forEach((g, j) => {
        const x0 = Math.min(...r.glyphs[j].flat().map((p) => p[0])),
          at = ([x, y]) => [x0 + x * r.h, r.base - y * r.h];
        const late = hash(j * 3.7, i + 2) * 0.09,
          dur = (DRAW_DUR - late) * (0.75 + hash(j, i + 9) * 0.25),
          part = {
            g: [r.glyphs[j]],
            x: x0,
            w: Math.max(...r.glyphs[j].flat().map((p) => p[0])) - x0,
            set: SET[i] + hash(j * 2.3, i + 4) * 0.09,
            mid: [],
            side: [],
          };
        parts.push(part);
        LETTER[WORDS[i][j]].forEach((st, b) => {
          lines(st, j * 5 + b * 3 + i).forEach(({ p, off }) => {
            const d = (st.to - st.from) * dur,
              t0 = DRAW[i] + late + st.from * dur;
            part[off ? "side" : "mid"].push(measure(p.map(at), t0 + off * d, d * (1 - off)));
          });
          along(st, 0.5).forEach((p) => {
            if (p[1] > 0.88) tops.push(at(p));
          });
          if (st.root) {
            const [x, y] = at(st.root);
            if (!ends.some((e) => Math.abs(e.x - x) < 1)) ends.push({ x, y });
          }
        });
      });
      ends.sort((a, b) => a.x - b.x);
      let link;
      if (i === LINES.length - 1) link = roots(ends, r.base);
      else {
        // hop the gap from the nearest stroke below
        const under = rows[0].tops,
          gap = GAP * L.w;
        link = ends.map((e) => {
          const s = under.reduce((a, b) =>
            Math.abs(b[0] - e.x) + Math.abs(b[1] - r.base) * 0.3 <
            Math.abs(a[0] - e.x) + Math.abs(a[1] - r.base) * 0.3
              ? b
              : a,
          );
          const dx = Math.abs(s[0] - e.x),
            y1 = r.base + gap * 0.72,
            y2 = Math.max(r.base + gap * 0.12, y1 - dx * 0.8);
          return measure(
            dx < 3 ? [s, [s[0], e.y]] : [s, [s[0], y1], [e.x, y2], [e.x, e.y]],
            DRAW[i] - HOP + hash(e.x, i) * 0.05,
            HOP,
          );
        });
      }
      rows.unshift({ i, r, link, tops, parts });
    }
    // lines that lead to the gears: from the bottom edge, and from the tops of the letters
    const trains = gears(L),
      [tl, br] = trains,
      first = br[0],
      span = H - first.y,
      links = [
        tl.map((g) => {
          const s = rows[0].tops.reduce((a, b) =>
              Math.abs(b[0] - g.x) < Math.abs(a[0] - g.x) ? b : a,
            ),
            dy = Math.min(Math.abs(s[0] - g.x) * 0.7, Math.max(0, s[1] - g.y));
          return measure([s, [g.x, s[1] - dy], [g.x, g.y]], GEARS[0].link, GEAR_LINK[0]);
        }),
        br.map((g, i) => {
          if (!i)
            return measure(
              [
                [g.x, H + 10],
                [g.x, g.y],
              ],
              0,
              GEAR_LINK[1],
            );
          const dx = first.x - g.x,
            leave = Math.min(H - span * 0.12, g.y + dx * 0.6 + span * (0.1 + 0.14 * i)),
            t0 = ((H - leave) / span) * GEAR_LINK[1];
          return measure(
            [
              [first.x, leave],
              [g.x, leave - dx * 0.6],
              [g.x, g.y],
            ],
            t0,
            Math.max(0.05, GEAR_LINK[1] - t0),
          );
        }),
      ];
    S = { L, rows, trains, links };
    shown = -1;
  }

  /* A finished line of letters only changes when the pen redraws it, so keep the drawing until then. */
  const kept = new Map();
  function keep(look, i, r, L, seed, amp) {
    const m = 14,
      x = Math.floor(L.x - m),
      y = Math.floor(r.top - m),
      w = Math.ceil(L.w + m * 2),
      h = Math.ceil(r.h + m * 2),
      key = look.face + i;
    let k = kept.get(key);
    if (!k) kept.set(key, (k = { c: document.createElement("canvas").getContext("2d") }));
    if (k.seed !== seed || k.L !== L) {
      k.seed = seed;
      k.L = L;
      size(k.c, w, h);
      k.c.translate(-x, -y);
      sketch(
        k.c,
        (sd, a) => trace(k.c, r.glyphs, a, sd),
        [L.x - 4, r.top - 4, L.w + 8, r.h + 8],
        look.face,
        look,
        L,
        seed,
        amp,
      );
    }
    return { image: k.c.canvas, x, y, w, h };
  }
  function letters(look, i, r, L, seed, amp) {
    const k = keep(look, i, r, L, seed, amp);
    if (!look.bg) {
      // the kept drawing can't cut into the gears behind it, so that happens here
      trace(ctx, r.glyphs, amp, seed);
      clearRound(ctx, look, L);
    }
    ctx.drawImage(k.image, k.x, k.y, k.w, k.h);
  }
  function title(t, look, linked) {
    const c = ctx,
      { L, rows, trains, links } = S,
      amp = wob(L),
      seed = Math.floor(t * PEN),
      thin = clamp(L.w * 0.0026, 1.2, 2.2);
    const lines = () => {
      c.strokeStyle = c.fillStyle = look.line;
      c.lineJoin = "miter";
      c.lineCap = "butt";
    };
    // gears sit behind the letters
    trains.forEach((train, k) => {
      const G = GEARS[k];
      turn(train, t, k ? -1 : 1);
      lines();
      if (linked && t < G.set + GEAR_SET) scratch(c, links[k], t, seed, thin, L);
      if (t <= G.draw) return;
      const set = clamp((t - G.set) / GEAR_SET);
      if (set > 0) {
        c.save();
        c.globalAlpha = 1;
        if (set < 1) {
          c.beginPath();
          train.forEach((g) => {
            const R = g.r * 1.2;
            c.rect(g.x - R, g.y + R - R * 2 * set, R * 2, R * 2 * set + 2);
          });
          c.clip();
        }
        train.forEach((g) => solidGear(c, g, look, L, seed));
        c.restore();
        lines();
      }
      if (set < 1)
        train.forEach((g) => gearLines(c, g, clamp((t - G.draw) / GEAR_DRAW[k]), thin, seed));
    });
    rows.forEach(({ i, r, link, parts }) => {
      lines();
      if (linked) scratch(c, link, t, seed, thin, L);
      if (t >= SET[i] + SET_DUR) return letters(look, i, r, L, seed, amp);
      if (t <= DRAW[i]) return;
      for (const p of parts) {
        // every letter keeps its own time
        const set = clamp((t - p.set) / 0.07),
          path = (sd, a) => trace(c, p.g, a, sd);
        if (set >= 1) {
          sketch(c, path, [p.x - 4, r.top - 4, p.w + 8, r.h + 8], look.face, look, L, seed, amp);
          lines();
          continue;
        }
        if (set <= 0) {
          scratch(c, p.mid, t, seed, thin, L);
          scratch(c, p.side, t, seed, thin, L);
          continue;
        }
        c.save();
        path(seed, amp);
        c.clip();
        for (const [g, full] of [
          [p.mid, 0.25],
          [p.side, 0.12],
        ]) {
          grow(c, g, t, seed, amp);
          c.lineWidth = thin + (r.h * full - thin) * set;
          c.stroke();
        }
        c.restore();
      }
    });
  }
  function draw(t) {
    // above the edge: white on the blue sheet. Below it: the page, title in blue
    const c = ctx,
      y = H * (1 - clamp((t - LIFT) / LIFT_DUR)),
      step = Math.floor(t * STEP + 0.001);
    if (step === shown && y >= H) return;
    shown = step;
    t = step / STEP;
    c.clearRect(0, 0, W, H);
    c.save();
    c.beginPath();
    c.rect(0, 0, W, y);
    c.clip();
    c.fillStyle = SHEET.bg;
    c.fillRect(0, 0, W, y);
    title(t, SHEET, true);
    c.restore();
    if (y < H) {
      c.save();
      c.beginPath();
      c.rect(0, y, W, H - y);
      c.clip();
      title(t, PAGE, false);
      c.restore();
    }
  }

  /* The finished words fly to the banner, each to its own place there: places[i] is { x, top, w } on this
     canvas. `progress` runs from 0 to 1. The gears stay behind and shrink away in the first half. */
  function land(t, places, progress) {
    const { L, rows, trains } = S,
      seed = Math.floor(t * PEN),
      left = clamp(1 - progress * 2);
    ctx.clearRect(0, 0, W, H);
    if (left > 0)
      trains.forEach((train, k) => {
        turn(train, t, k ? -1 : 1);
        train.forEach((g) => {
          ctx.save();
          ctx.translate(g.x, g.y);
          ctx.scale(left, left);
          ctx.translate(-g.x, -g.y);
          solidGear(ctx, g, PAGE, L, seed);
          ctx.restore();
        });
      });
    rows.forEach(({ i, r }) => {
      const k = keep(PAGE, i, r, L, seed, wob(L)),
        to = places[i],
        scale = 1 + (to.w / L.w - 1) * progress,
        x = L.x + (to.x - L.x) * progress,
        y = r.top + (to.top - r.top) * progress;
      ctx.drawImage(k.image, x + (k.x - L.x) * scale, y + (k.y - r.top) * scale, k.w * scale, k.h * scale);
    });
  }

  setUp();
  return { draw, land };
}
