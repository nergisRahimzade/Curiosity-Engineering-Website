// How the branching lines run through each letter of the opening title.
// Only the letters in the title are here. To change the words, add the missing letters and glyphs.json.
import { hash } from "./pen";

/* ---------- how each letter is built ----------
   A stroke is given by its two edges. One line runs up the middle of it; two more branch off
   that line at an angle and run beside it. Every line is straight and every turn is a sharp angle.
   Node: [ax,ay, bx,by] is the next point on edge a and edge b. Four more numbers
   [.., cax,cay, cbx,cby] name the corner of a round letter, which is cut off at an angle.
   Units: cap height = 1, y points UP from the baseline.
   from/to: when the stroke is drawn within its letter. root: where a branch joins it from below. */
const R = (from, to, nodes, root) => ({ from, to, nodes, root });
const flip = (r, w) => ({
  ...r,
  nodes: r.nodes.map((n) => n.map((v, i) => (i % 2 ? v : w - v))),
  root: r.root && [w - r.root[0], r.root[1]],
});
const stem = (a, b, to = 1, top = 1) =>
  R(
    0,
    to,
    [
      [a, 0, b, 0],
      [a, top, b, top],
    ],
    [(a + b) / 2, 0],
  );
const arm = (from, to, x0, x1, y0, y1) =>
  R(from, to, [
    [x0, y1, x0, y0],
    [x1, y1, x1, y0],
  ]);
const MID = [0.265, 0.07];
const FOOT = [
  [0.265, 0, 0.265, 0.14],
  [0, 0.25, 0.19, 0.2, 0, 0, 0.19, 0.14],
]; // from bottom centre, out to the left
const HEAD = [
  [0, 0.75, 0.19, 0.8],
  [0.265, 1, 0.265, 0.86, 0, 1, 0.19, 0.86],
]; // up the left side, over to top centre
const HOOK = [
  ...FOOT,
  ...HEAD,
  [0.53, 0.75, 0.34, 0.8, 0.53, 1, 0.34, 0.86],
  [0.53, 0.63, 0.34, 0.63],
];
const halfY = R(0.3, 1, [
  [0.19, 0.24, 0.2815, 0.42],
  [0.07, 0.72, 0.25, 0.76],
  [0, 1, 0.19, 1],
]);
const W1 = R(
  0,
  1,
  [
    [0.1, 0, 0.25, 0],
    [0.083, 0.17, 0.24, 0.17],
    [0.046, 0.54, 0.22, 0.54],
    [0, 1, 0.19, 1],
  ],
  [0.175, 0],
);
const W2 = R(
  0,
  1,
  [
    [0.25, 0, 0.4, 0],
    [0.27, 0.17, 0.43, 0.17],
    [0.27, 0.54, 0.455, 0.54],
    [0.36, 1, 0.479, 1],
  ],
  [0.325, 0],
);
export const LETTER = {
  I: [stem(0, 0.19)],
  E: [
    stem(0, 0.19),
    arm(0.085, 0.45, 0.095, 0.43, 0, 0.17),
    arm(0.5, 0.85, 0.095, 0.42, 0.43, 0.59),
    arm(0.86, 1, 0.095, 0.43, 0.83, 1),
  ],
  T: [stem(0.16, 0.35, 0.8), arm(0.72, 1, 0.255, 0, 0.83, 1), arm(0.72, 1, 0.255, 0.51, 0.83, 1)],
  Y: [stem(0.19, 0.375, 0.4, 0.36), halfY, flip(halfY, 0.563)],
  U: [
    R(0, 1, [...FOOT, [0, 1, 0.19, 1]], MID),
    flip(R(0, 1, [...FOOT, [0, 1, 0.19, 1]], MID), 0.53),
  ],
  O: [R(0, 1, [...FOOT, ...HEAD], MID), flip(R(0, 1, [...FOOT, ...HEAD], MID), 0.533)],
  C: [R(0, 1, HOOK, MID), flip(R(0, 0.4, [...FOOT, [0, 0.38, 0.19, 0.38]], MID), 0.53)],
  G: [
    R(0, 1, HOOK, MID),
    flip(R(0, 0.5, [...FOOT, [0, 0.49, 0.19, 0.49]], MID), 0.533),
    arm(0.5, 0.7, 0.44, 0.28, 0.33, 0.49),
  ],
  S: [
    R(
      0,
      1,
      [
        [0.265, 0, 0.265, 0.14],
        [0.53, 0.25, 0.34, 0.2, 0.53, 0, 0.34, 0.14],
        [0.53, 0.36, 0.34, 0.32],
        [0.3, 0.58, 0.25, 0.415, 0.53, 0.53, 0.34, 0.4],
        [0.19, 0.7, 0, 0.67, 0.19, 0.6, 0, 0.46],
        [0.19, 0.8, 0, 0.76],
        [0.265, 0.86, 0.265, 1, 0.19, 0.86, 0, 1],
        [0.34, 0.8, 0.53, 0.75, 0.34, 0.86, 0.53, 1],
        [0.34, 0.63, 0.53, 0.63],
      ],
      MID,
    ),
    R(0, 0.35, [...FOOT, [0, 0.38, 0.19, 0.38]], MID),
  ],
  N: [
    R(
      0,
      1,
      [
        [0, 0, 0.18, 0],
        [0, 0.38, 0.16, 0.38],
        [0, 0.84, 0.13, 0.84],
        [0, 1, 0.13, 1],
      ],
      [0.09, 0],
    ),
    R(
      0,
      1,
      [
        [0.29, 0, 0.45, 0],
        [0.2, 0.55, 0.37, 0.55],
        [0.13, 1, 0.27, 1],
      ],
      [0.37, 0],
    ),
    R(
      0,
      1,
      [
        [0.45, 0, 0.58, 0],
        [0.45, 0.17, 0.58, 0.17],
        [0.41, 0.57, 0.58, 0.57],
        [0.4, 1, 0.58, 1],
      ],
      [0.515, 0],
    ),
  ],
  W: [W1, W2, flip(W2, 0.958), flip(W1, 0.958)],
  R: [
    stem(0, 0.19, 0.8),
    R(
      0,
      0.45,
      [
        [0.32, 0, 0.52, 0],
        [0.22, 0.36, 0.41, 0.37],
      ],
      [0.42, 0],
    ),
    R(0.35, 1, [
      [0.095, 0.34, 0.095, 0.5],
      [0.27, 0.34, 0.25, 0.5],
      [0.51, 0.6, 0.32, 0.58, 0.51, 0.36, 0.32, 0.5],
      [0.51, 0.74, 0.32, 0.76],
      [0.25, 1, 0.25, 0.83, 0.51, 1, 0.32, 0.83],
      [0.095, 1, 0.095, 0.83],
    ]),
  ],
  B: [
    stem(0, 0.19, 0.8),
    R(0.05, 0.65, [
      [0.095, 0, 0.095, 0.17],
      [0.25, 0, 0.235, 0.17],
      [0.5, 0.24, 0.31, 0.25, 0.5, 0, 0.31, 0.17],
      [0.5, 0.32, 0.31, 0.34],
      [0.3, 0.51, 0.235, 0.43, 0.5, 0.51, 0.31, 0.43],
      [0.095, 0.51, 0.095, 0.43],
    ]),
    R(0.5, 1, [
      [0.095, 0.51, 0.095, 0.59],
      [0.3, 0.51, 0.235, 0.59],
      [0.5, 0.72, 0.31, 0.68, 0.5, 0.53, 0.31, 0.59],
      [0.5, 0.76, 0.31, 0.76],
      [0.25, 1, 0.235, 0.83, 0.5, 1, 0.31, 0.83],
      [0.095, 1, 0.095, 0.83],
    ]),
  ],
};
/* One line along a stroke: m = 0 is edge a, 1 is edge b. The same stroke always gives the same number of points. */
export function along(r, m) {
  const mix = (a, b, q = m) => a + (b - a) * q,
    p = [];
  r.nodes.forEach((n, j) => {
    const [ax, ay, bx, by, cax, cay, cbx, cby] = n,
      to = [mix(ax, bx), mix(ay, by)];
    if (!j) return p.push(to);
    const last = p[p.length - 1],
      pts = [];
    if (cax !== undefined) {
      const c = [mix(cax, cbx), mix(cay, cby)],
        k = 0.42;
      pts.push(
        [mix(last[0], c[0], k), mix(last[1], c[1], k)],
        [mix(to[0], c[0], k), mix(to[1], c[1], k)],
      );
    }
    pts.push(to);
    const o = r.nodes[j - 1],
      len = Math.hypot((ax + bx - o[0] - o[2]) / 2, (ay + by - o[1] - o[3]) / 2),
      steps = pts.length > 1 ? 2 : Math.max(2, Math.ceil(len / 0.06));
    let from = last;
    for (const q of pts) {
      for (let i = 1; i <= steps; i++)
        p.push([mix(from[0], q[0], i / steps), mix(from[1], q[1], i / steps)]);
      from = q;
    }
  });
  return p;
}
/* The middle line, and the two that branch off it. off: when each branch starts, as a share of the stroke. */
export function lines(r, seed) {
  const mid = along(r, 0.5),
    n = mid.length,
    out = [{ p: mid, off: 0 }];
  [0.17, 0.83].forEach((m, k) => {
    const side = along(r, m),
      i = Math.min(
        n - 3,
        Math.round((0.06 + hash(seed, k + 3) * 0.16 + (k ^ (seed & 1)) * 0.12) * n),
      ),
      j = Math.min(n - 1, i + (n > 12 ? 2 : 1));
    out.push({ p: [mid[i], ...side.slice(j)], off: i / n });
  });
  return out;
}
