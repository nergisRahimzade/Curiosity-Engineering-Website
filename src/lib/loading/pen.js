// The pen for the loading sketches: small, flat drawings with an uneven outline, one flat colour and a little hatching.
// Not a plan task; Coby asked for them on 2026-12-31. The randomness and the hatching are the drawn title's own
// (src/lib/opening/pen.js).
import { clamp, hatch, noise } from "@/lib/opening/pen";

export const lerp = (a, b, u) => a + (b - a) * u;
export const part = (t, from, to) => clamp((t - from) / (to - from));
export const ease = (u) => u * u * (3 - 2 * u);
export const out = (u) => 1 - (1 - u) ** 2.4;
export const wobble = (u, f = 16, k = 8) => (u <= 0 ? 0 : Math.exp(-k * u) * Math.cos(f * u));
export const mix = (a, b, k) =>
  "#" +
  [1, 3, 5]
    .map((i) =>
      Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

export const turnBy = (r, x, y) => [Math.cos(r) * x - Math.sin(r) * y, Math.sin(r) * x + Math.cos(r) * y];
// Places a drawing: its own units -> the screen
export const place =
  (x, y, scale, r = 0, sx = 1, sy = 1) =>
  ([px, py]) => {
    const [a, b] = turnBy(r, px * sx * scale, py * sy * scale);
    return [x + a, y + b];
  };
// Cuts straight edges into short pieces so they can wobble
export function cut(pts, closed, n = 6) {
  const res = [],
    m = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < m; i++) {
    const a = pts[i],
      b = pts[(i + 1) % pts.length];
    for (let k = 0; k < n; k++) res.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  if (!closed) res.push(pts[pts.length - 1]);
  return res;
}
// A smooth curve through the points
export function curve(pts, closed, n = 6) {
  const res = [],
    L = pts.length,
    at = (i) => (closed ? pts[(i + L) % L] : pts[clamp(i, 0, L - 1)]);
  for (let i = 0; i < (closed ? L : L - 1); i++) {
    const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      res.push(
        [0, 1].map(
          (d) =>
            0.5 *
            (2 * q[d] +
              (r[d] - p[d]) * t +
              (2 * p[d] - 5 * q[d] + 4 * r[d] - s[d]) * t * t +
              (3 * q[d] - p[d] - 3 * r[d] + s[d]) * t ** 3),
        ),
      );
    }
  }
  if (!closed) res.push(pts[L - 1]);
  return res;
}
// The points as an unsteady hand would put them, a little different in every drawing
const shaky = (pts, amp, s) =>
  pts.map(([x, y], i) => [x + noise(i * 0.33 + s * 7.3, s * 1.9) * amp, y + noise(i * 0.33 + 40, s * 5.1) * amp]);
// One pull of the pen: thin where it lands and lifts, uneven in between
function stroke(c, pts, width, s) {
  const L = [],
    R = [],
    n = pts.length - 1;
  pts.forEach(([x, y], i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(n, i + 1)],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = (width * (0.75 + noise(i * 0.21 + s, 7) * 0.9) * Math.min(1, 0.35 + Math.min(i, n - i) * 0.3)) / 2;
    const nx = (-(b[1] - a[1]) / d) * w,
      ny = ((b[0] - a[0]) / d) * w;
    L.push([x + nx, y + ny]);
    R.push([x - nx, y - ny]);
  });
  c.beginPath();
  L.concat(R.reverse()).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
export const boxOf = (pts) => {
  const xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]),
    x = Math.min(...xs),
    y = Math.min(...ys);
  return [x, y, Math.max(...xs) - x, Math.max(...ys) - y];
};
export const ring = (x, y, r, n = 8) =>
  curve(
    Array.from({ length: n }, (_, i) => [
      x + Math.cos((i * 2 * Math.PI) / n) * r,
      y + Math.sin((i * 2 * Math.PI) / n) * r,
    ]),
    true,
    3,
  );

const PEN = 0.72; // small drawings need a finer pen...
const SHAKE = 0.5; // ...and a steadier hand

// A pen for one drawing on canvas context `c`. `ink` holds the palette as hex colours. `seed` decides how the lines
// wobble: another seed is the same drawing made again by hand.
export function createPen(c, ink, seed) {
  function line(pts, { closed = false, colour = ink.fg, w = 2, loose = true } = {}) {
    const u = PEN,
      key = seed + (pts.length % 13) * 0.37;
    if (closed) pts = pts.concat(pts.slice(0, 3)); // the pen runs a little past where it began
    if (loose) {
      c.fillStyle = mix(ink.bg, colour, 0.38);
      stroke(c, shaky(pts, 6 * SHAKE, key + 31), w * 0.6 * u, key + 9);
    }
    c.fillStyle = colour;
    stroke(c, shaky(pts, 2.2 * SHAKE, key), w * u, key);
  }
  // Flat colour, broken hatching for shade, then the outline. `dark` (0 to 1) is where, from the left, the second
  // layer of hatching starts.
  function shape(pts, { fill = ink.bg, hatched = fill !== ink.bg, dark = 0.55, shade = 0.5, ...pen } = {}) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (hatched) {
      const b = boxOf(pts);
      c.save();
      c.clip();
      c.strokeStyle = mix(fill, "#121212", shade);
      c.lineWidth = 0.7;
      const a = c.globalAlpha;
      c.globalAlpha = a * 0.55;
      hatch(c, ...b, 5, 0.8, seed, 5);
      c.globalAlpha = a * 0.8;
      hatch(c, b[0] + b[2] * dark, b[1], b[2] * (1 - dark), b[3], 4, -0.7, seed, 5);
      c.restore();
    }
    line(pts, { closed: true, ...pen });
  }
  function glow(x, y, r, colour, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colour + "aa");
    g.addColorStop(1, colour + "00");
    c.save();
    c.globalAlpha *= a;
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }
  // Draws something at part strength
  const faint = (a, draw) => {
    if (a <= 0.02) return;
    c.save();
    c.globalAlpha *= a;
    draw();
    c.restore();
  };

  return { line, shape, glow, faint };
}
