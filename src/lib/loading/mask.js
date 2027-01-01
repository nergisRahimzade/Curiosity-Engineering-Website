// Loading sketch 2: an Iron Man mask turns all the way around. From Coby's sketch, in the colours of Home's helmet.
import { boxOf, curve, cut, ease, lerp, ring } from "./pen";

const STEEL = "#a3b0bb",
  PALE = "#f3f6f8",
  ICE = "#8fdcff"; // the helmet keeps Home's colours in dark and light mode
const both = (half) =>
  half.concat(
    half
      .slice()
      .reverse()
      .map(([x, y]) => [-x, y]),
  );
const other = (pts) => pts.map(([x, y]) => [-x, y]);
const sides = (half) => half.concat(other(half.slice(1, -1).reverse())); // for the outline: starts at the top, goes round
const F_EYE = [[0.16, -0.04], [0.56, -0.14], [0.56, 0.02], [0.2, 0.05]];
// Five drawings, an eighth of a turn apart: front, three quarters, side, three quarters from behind, back. The other
// three are these mirrored. Points in the same order belong together, so the poses between two drawings are drawn
// by going part of the way from one to the next, the way an animator draws in-betweens. `seen` is how strongly
// a part shows in that drawing.
const KEYS = [
  {
    // front
    head: sides([
      [0, -1], [0.42, -0.97], [0.67, -0.84], [0.74, -0.4], [0.74, 0.1], [0.71, 0.5], [0.58, 0.84], [0.3, 0.98],
      [0, 1],
    ]),
    plate: both([
      [0.25, -0.42], [0.34, -0.66], [0.61, -0.69], [0.62, -0.2], [0.68, -0.1], [0.63, 0.3], [0.48, 0.58],
      [0.28, 0.88],
    ]),
    right: F_EYE,
    left: other(F_EYE),
    mouth: both([[0.2, 0.55], [0.37, 0.64], [0.28, 0.88]]),
    ear: [0.74, 0, 0.01, 0.15],
    seam: [[0.74, -0.6], [0.78, -0.1], [0.72, 0.5]],
    seen: { plate: 1, right: 1, left: 1, mouth: 1, ear: 0, seam: 0 },
  },
  {
    // three quarters
    head: [
      [0.08, -1], [0.45, -0.93], [0.74, -0.68], [0.88, -0.25], [0.86, 0.2], [0.74, 0.58], [0.5, 0.86], [0.2, 0.99],
      [-0.12, 1], [-0.36, 0.95], [-0.53, 0.78], [-0.63, 0.45], [-0.7, 0.1], [-0.71, -0.35], [-0.6, -0.74],
      [-0.3, -0.95],
    ],
    plate: [
      [0.18, -0.42], [0.22, -0.7], [0.45, -0.74], [0.43, -0.2], [0.47, -0.08], [0.39, 0.3], [0.2, 0.56], [0, 0.88],
      [-0.36, 0.86], [-0.51, 0.58], [-0.6, 0.3], [-0.67, -0.08], [-0.65, -0.2], [-0.63, -0.6], [-0.48, -0.65],
      [-0.42, -0.41],
    ],
    right: [[0.04, -0.05], [0.38, -0.14], [0.36, 0.02], [0.08, 0.05]],
    left: [[-0.3, -0.04], [-0.6, -0.1], [-0.59, 0.02], [-0.33, 0.05]],
    mouth: [[-0.02, 0.55], [0.13, 0.64], [0, 0.88], [-0.34, 0.86], [-0.45, 0.64], [-0.36, 0.55]],
    ear: [0.64, 0, 0.07, 0.16],
    seam: [[0.72, -0.6], [0.87, -0.1], [0.74, 0.5]],
    seen: { plate: 1, right: 1, left: 1, mouth: 1, ear: 0.9, seam: 0 },
  },
  {
    // side
    head: [
      [0.1, -1], [0.5, -0.92], [0.82, -0.62], [0.92, -0.2], [0.86, 0.22], [0.7, 0.52], [0.52, 0.74], [0.28, 0.9],
      [-0.08, 0.98], [-0.42, 0.98], [-0.57, 0.82], [-0.6, 0.5], [-0.71, 0.08], [-0.74, -0.3], [-0.62, -0.72],
      [-0.3, -0.95],
    ],
    plate: [
      [-0.5, -0.44], [-0.42, -0.72], [-0.19, -0.75], [-0.14, -0.2], [-0.08, -0.08], [-0.14, 0.3], [-0.26, 0.54],
      [-0.3, 0.95], [-0.5, 0.92], [-0.59, 0.58], [-0.63, 0.3], [-0.71, -0.05], [-0.73, -0.25], [-0.69, -0.5],
      [-0.65, -0.6], [-0.6, -0.46],
    ],
    right: [[-0.53, -0.05], [-0.2, -0.14], [-0.22, 0.02], [-0.48, 0.05]],
    left: [[-0.7, -0.04], [-0.71, -0.06], [-0.71, 0.02], [-0.7, 0.05]],
    mouth: [[-0.42, 0.57], [-0.27, 0.66], [-0.3, 0.95], [-0.5, 0.92], [-0.58, 0.66], [-0.57, 0.57]],
    ear: [0.2, 0, 0.16, 0.17],
    seam: [[0.78, -0.62], [0.9, -0.1], [0.72, 0.48]],
    seen: { plate: 1, right: 1, left: 0, mouth: 1, ear: 1, seam: 0 },
  },
  {
    // three quarters from behind
    head: [
      [0.02, -1], [0.42, -0.95], [0.72, -0.7], [0.84, -0.25], [0.8, 0.2], [0.68, 0.56], [0.5, 0.8], [0.24, 0.93],
      [-0.06, 0.97], [-0.34, 0.95], [-0.54, 0.8], [-0.66, 0.5], [-0.74, 0.1], [-0.76, -0.35], [-0.64, -0.76],
      [-0.34, -0.96],
    ],
    plate: [
      [-0.7, -0.44], [-0.66, -0.68], [-0.6, -0.72], [-0.56, -0.2], [-0.54, -0.08], [-0.56, 0.3], [-0.56, 0.55],
      [-0.48, 0.84], [-0.52, 0.82], [-0.64, 0.55], [-0.69, 0.3], [-0.74, -0.08], [-0.75, -0.2], [-0.74, -0.45],
      [-0.7, -0.6], [-0.73, -0.44],
    ],
    right: [[-0.72, -0.05], [-0.62, -0.1], [-0.62, 0.01], [-0.71, 0.05]],
    left: [[-0.73, -0.04], [-0.73, -0.06], [-0.73, 0.02], [-0.73, 0.05]],
    mouth: [[-0.6, 0.6], [-0.56, 0.66], [-0.5, 0.84], [-0.53, 0.82], [-0.62, 0.66], [-0.62, 0.6]],
    ear: [-0.28, 0, 0.13, 0.17],
    seam: [[0.28, -0.9], [0.52, -0.1], [0.38, 0.84]],
    seen: { plate: 0.9, right: 0, left: 0, mouth: 0, ear: 1, seam: 0.8 },
  },
  {
    // back
    head: sides([
      [0, -1], [0.4, -0.96], [0.68, -0.78], [0.76, -0.36], [0.76, 0.1], [0.7, 0.5], [0.55, 0.8], [0.28, 0.94],
      [0, 0.96],
    ]),
    plate: null,
    right: null,
    left: null,
    mouth: null,
    ear: [-0.75, 0, 0.01, 0.16],
    seam: [[0, -0.92], [0, -0.1], [0, 0.88]],
    seen: { plate: 0, right: 0, left: 0, mouth: 0, ear: 0, seam: 1 },
  },
];
// Going on from the back, the same drawings are used in reverse, mirrored
const around = (k) => {
  if (k <= 4) return KEYS[k];
  const K = KEYS[8 - k],
    flip = (p, turn) => p && (turn ? p.map((_, i) => p[(p.length - i) % p.length]) : p).map(([x, y]) => [-x, y]);
  const back = (p) => p && flip(p).reverse();
  return {
    head: flip(K.head, true),
    plate: back(K.plate),
    right: flip(K.left),
    left: flip(K.right),
    mouth: back(K.mouth),
    ear: [-K.ear[0], ...K.ear.slice(1)],
    seam: flip(K.seam),
    seen: { ...K.seen, right: K.seen.left, left: K.seen.right },
  };
};
export function mask({ line, shape, glow, faint }, t, W, H) {
  const DARK = "#14181c",
    h = 58,
    go = (Math.max(0, t - 0.2) / 2.1) % 1,
    turn = 8 * lerp(go, ease(go), 0.45),
    k = Math.min(7, Math.floor(turn)),
    u = turn - k;
  const A = around(k),
    B = around(k + 1),
    at = ([x, y]) => [W / 2 + x * h, H / 2 + y * h];
  const between = (p, q) => (!p ? q : !q ? p : p.map((a, i) => [lerp(a[0], q[i][0], u), lerp(a[1], q[i][1], u)]));
  const show = (name, draw) => faint(lerp(A.seen[name], B.seen[name], u), () => draw(between(A[name], B[name])));
  shape(curve(between(A.head, B.head), true, 4).map(at), { fill: STEEL, w: 2.1 });
  // the seam down the back and the disc over the ear, so it reads from behind too
  show("seam", (p) => line(curve(p, false, 8).map(at), { colour: DARK, w: 1.7 }));
  const [ex, ey, rx, ry] = A.ear.map((a, i) => lerp(a, B.ear[i], u));
  faint(lerp(A.seen.ear, B.seen.ear, u), () =>
    line(
      ring(0, 0, 1).map(([x, y]) => at([ex + x * rx, ey + y * ry])),
      { closed: true, colour: DARK, w: 1.6, loose: false },
    ),
  );
  show("plate", (p) =>
    shape(cut(p, true, 4).map(at), { fill: PALE, colour: DARK, w: 1.9, loose: false, dark: 0.8, shade: 0.35 }),
  );
  show("mouth", (p) => line(cut(p, true, 4).map(at), { closed: true, colour: DARK, w: 1.7, loose: false }));
  for (const eye of ["left", "right"])
    show(eye, (p) => {
      const pts = cut(p, true, 4).map(at),
        b = boxOf(pts);
      shape(pts, { fill: ICE, hatched: false, colour: DARK, w: 1.5, loose: false });
      glow(b[0] + b[2] / 2, b[1] + b[3] / 2, 5 + b[2] * 0.8, "#5cc8ff", 0.6);
    });
}
