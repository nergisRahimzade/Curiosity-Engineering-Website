// The two gears behind the opening title: their size, place, teeth and turning.
import { clamp, hash, noise, sketch, wob } from "./pen";

const SPIN = 0.9; // turning speed, in radians a second

/* ---------- gears ----------
   One behind each corner of the title, in two sizes. n: teeth.
   A corner can hold several: give each extra gear an `at`, the angle in degrees from the gear before it, and they mesh. */
const TOOTH = 0.0145; // tooth size, as a share of the title width
const TRAINS = [
  { x: 0.04, y: -0.022, gears: [{ n: 11 }] },
  { x: 0.955, y: 0.03, gears: [{ n: 14 }] },
];
export function gears(L) {
  return TRAINS.map((T, k) => {
    const out = [];
    T.gears.forEach((g, i) => {
      const r = (g.n * TOOTH * L.w) / 2,
        before = out[i - 1],
        a = ((g.at || 0) * Math.PI) / 180;
      out.push({
        n: g.n,
        r,
        a,
        x: before ? before.x + Math.cos(a) * (before.r + r) : L.x + T.x * L.w,
        y: before ? before.y + Math.sin(a) * (before.r + r) : L.y + (k ? L.h : 0) + T.y * L.w,
      });
    });
    return out;
  });
}
export function turn(train, time, dir) {
  // each gear is set by the one before it, tooth into gap
  train.forEach((g, i) => {
    const b = train[i - 1],
      p = (Math.PI * 2) / g.n;
    g.phi = b
      ? g.a + Math.PI - p / 2 + (p * (g.a - b.phi)) / ((Math.PI * 2) / b.n)
      : dir * time * SPIN;
  });
}
function rim(g) {
  // straight-sided teeth, starting at the foot of the gear
  const p = [],
    add = (TOOTH * 0.95 * g.r * 2) / (g.n * TOOTH),
    w = (Math.PI * 2) / g.n;
  for (let i = 0; i < g.n; i++)
    for (const [q, r] of [
      [-0.3, g.r - add * 0.55],
      [-0.17, g.r + add * 0.45],
      [0.17, g.r + add * 0.45],
      [0.3, g.r - add * 0.55],
    ])
      p.push([(i + q) * w, r]);
  return p;
}
const polar = (g, a, r) => [g.x + Math.cos(a + g.phi) * r, g.y + Math.sin(a + g.phi) * r];
function gearPath(c, g) {
  const holes = g.n > 10 ? 5 : 0,
    loops = [rim(g), Array.from({ length: 10 }, (_, i) => [(-i * Math.PI) / 5, g.r * 0.2])];
  return (seed, amp) => {
    const nudge = ([a, r]) => {
      const lx = Math.cos(a) * r,
        ly = Math.sin(a) * r,
        [x, y] = polar(g, a, r);
      return [
        x + noise(lx * 0.06 + seed * 7.3 + g.n, ly * 0.06) * amp * 0.8,
        y + noise(lx * 0.06, ly * 0.06 + seed * 5.1 + g.n) * amp * 0.8,
      ];
    };
    c.beginPath();
    loops.forEach((l) => {
      l.forEach((q, i) => {
        const [x, y] = nudge(q);
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      });
      c.closePath();
    });
    for (let h = 0; h < holes; h++) {
      const a = (h * Math.PI * 2) / holes,
        hx = Math.cos(a) * g.r * 0.52,
        hy = Math.sin(a) * g.r * 0.52;
      for (let i = 0; i <= 9; i++) {
        const b = (-i * Math.PI) / 4.5,
          x = hx + Math.cos(b) * g.r * 0.17,
          y = hy + Math.sin(b) * g.r * 0.17,
          q = nudge([Math.atan2(y, x), Math.hypot(x, y)]);
        i ? c.lineTo(...q) : c.moveTo(...q);
      }
      c.closePath();
    }
  };
}
/* A gear as it is being built: spokes run out from the hub, then the teeth are drawn round from the spokes. */
export function gearLines(c, g, u0, width, seed) {
  const polar = (g, a, r) => {
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    return [
      g.x + Math.cos(a + g.phi) * r + noise(x * 0.07 + seed * 7.3, y * 0.07) * 5,
      g.y + Math.sin(a + g.phi) * r + noise(x * 0.07, y * 0.07 + seed * 5.1) * 5,
    ];
  };
  const spokes = g.n > 10 ? 5 : 4,
    pts = rim(g),
    per = pts.length / spokes;
  c.beginPath();
  for (let k = 0; k < spokes; k++) {
    const u = clamp(u0 * (1.35 - hash(k, g.n) * 0.35) - (1 - u0) * hash(k, g.n + 3) * 0.35),
      reach = clamp(u / 0.45),
      round = clamp((u - 0.35) / 0.65); // no two spokes keep pace
    const from = Math.round(k * per),
      a = pts[from][0];
    c.moveTo(g.x, g.y);
    c.lineTo(...polar(g, a, pts[from][1] * reach));
    if (round > 0) {
      const go = per * round + 0.001;
      c.moveTo(...polar(g, ...pts[from]));
      for (let i = 1; i <= Math.ceil(go); i++) {
        const [x0, y0] = polar(g, ...pts[(from + i - 1) % pts.length]),
          [x1, y1] = polar(g, ...pts[(from + i) % pts.length]),
          v = Math.min(1, go - i + 1);
        c.lineTo(x0 + (x1 - x0) * v, y0 + (y1 - y0) * v);
      }
      const [hx, hy] = polar(g, a, g.r * 0.2);
      c.moveTo(hx, hy);
      for (let i = 1; i <= 2; i++)
        c.lineTo(...polar(g, a + ((i * Math.PI) / spokes) * round, g.r * 0.2));
    }
  }
  c.lineWidth = width;
  c.stroke();
}
export function solidGear(c, g, look, L, seed) {
  const R = g.r * 1.15;
  // Shaded from dark blue at the bottom to light blue at the top. The shading stays put as the gear turns.
  const shade = c.createLinearGradient(0, g.y + g.r, 0, g.y - g.r);
  shade.addColorStop(0, look.gearDark);
  shade.addColorStop(1, look.gearLight);
  sketch(
    c,
    gearPath(c, g),
    [g.x - R, g.y - R, R * 2, R * 2],
    shade,
    { ...look, hatch: look.gearHatch },
    L,
    seed,
    wob(L) * 0.7,
  );
}
function size(ctx, w, h) {
  const r = Math.min(2, devicePixelRatio || 1);
  ctx.canvas.width = Math.round(w * r);
  ctx.canvas.height = Math.round(h * r);
  ctx.setTransform(r, 0, 0, r, 0, 0);
}
