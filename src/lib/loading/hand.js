// Loading sketch 3: a prosthetic hand is tinkered on with a screwdriver. From Coby's sketch.
import { clamp, hash } from "@/lib/opening/pen";
import { curve, cut, ease, mix, place, ring, turnBy } from "./pen";

// Units are the sketch's own pixels, measured from the middle of the hand.
const PALM = [
  [-70, 33], [-71, 20], [-60, 8], [-40, -1], [-20, -7], [2, -13], [24, -11], [46, -4], [62, 9], [64, 22], [52, 33],
  [30, 34], [-20, 32],
];
const CUFF = [[-71, 30], [31, 31], [24, 55], [-71, 55]];
const BACK_PLATE = [[-7, 3], [-2, -1], [24, -1], [30, 4], [30, 14], [25, 18], [-4, 18], [-8, 12]];
const KNUCKLES = [[6, -8, 27, 18], [25, -7, 30, 19], [43, 1, 29, 19], [56, 14, 24, 17]]; // x, y, bone length, width
const MARKS = [
  [[-117, -54], [-92, -53]],
  [[-120, 3], [-78, 4]],
  [[32, -66], [83, -74]],
  [[-24, -20], [-14, -33]],
  [[-64, -78], [-63, -77]],
  [[-13, -70], [-12, -69]],
];
export function hand({ line, shape, glow, faint, ink }, time, W, H) {
  // three small turns of the screwdriver, the light comes on, and round again
  const AGAIN = 2.2,
    t = Math.max(0, time - 0.25) % AGAIN,
    at0 = place(W / 2, H / 2, 0.86),
    steel = ink.muted;
  const k = clamp(t / 0.5, 0, 3),
    n = Math.min(2, Math.floor(k)),
    u = k - n,
    on = k < 3,
    done = k >= 3;
  const push = on ? Math.sin(Math.PI * u) : 0,
    spin = (n + ease(Math.min(1, u * 1.5))) * 1.5,
    at = (p) => at0([p[0], p[1] + push]);
  const thin = { w: 1.5, loose: false };
  shape(cut(CUFF, true, 6).map(at), { fill: mix(ink.bg, ink.wood, 0.75), w: 1.8 });
  for (let i = 0; i < 9; i++)
    line(
      cut(
        [
          [-62 + i * 10, 34],
          [-62.5 + i * 10, 44 + hash(i, 2) * 7],
        ],
        false,
        3,
      ).map(at),
      thin,
    );
  // fingers, farthest first; each turn makes two of them twitch a little
  KNUCKLES.forEach(([x, y, len, wd], i) => {
    const twitch = on && (i + n) % 2 === 0 ? push * 0.14 : 0,
      bones = [];
    let a = -0.6 + i * 0.07 + twitch * 0.5,
      p = [x, y];
    for (let b = 0; b < 3; b++) {
      const L = len * [1.05, 0.9, 0.8][b],
        w = (wd * [1, 0.94, 0.86][b]) / 2,
        o = p,
        d = a,
        q = (m, e) => {
          const [f, g] = turnBy(d, m, e);
          return [o[0] + f, o[1] + g];
        };
      bones.push(
        b < 2
          ? cut([q(1, -w), q(L - 2, -w * 0.92), q(L - 2, w * 0.92), q(1, w)], true, 4)
          : curve(
              [q(1, -w), q(L * 0.65, -w * 0.9), q(L, -w * 0.3), q(L, w * 0.4), q(L * 0.65, w * 0.9), q(1, w)],
              true,
              3,
            ),
      );
      p = q(L, 0);
      a += 0.07 + twitch;
    }
    bones.reverse().forEach((pts) => shape(pts.map(at), { fill: steel, w: 1.7, loose: false }));
  });
  shape(curve(PALM, true, 5).map(at), { fill: steel });
  shape(curve(BACK_PLATE, true, 4).map(at), { fill: ink.accent, w: 1.6 });
  if (done) glow(...at([12, 8.5]), 20, ink.led, 0.8);
  // one small light comes on when the screw is tight
  shape(ring(12, 8.5, 3.6, 6).map(at), done ? { ...thin, fill: ink.led, hatched: false } : thin);
  shape(
    cut(
      [[56, 41], [68, 32], [85, 29], [80, 51], [60, 58]],
      true,
      4,
    ).map(at),
    { fill: steel, w: 1.8 },
  );
  shape(
    curve(
      [[6, 52], [22, 43], [44, 43], [60, 47], [60, 56], [44, 60], [20, 59]],
      true,
      4,
    ).map(at),
    { fill: steel, w: 1.8 },
  );
  // the screwdriver is the sketch's cone; the lines on it slide round as it turns
  const lean = on ? Math.sin(spin * 2) * 0.04 : 0,
    tool = ([x, y]) => {
      const [a, b] = turnBy(-0.34 + lean, x, y);
      return at0([-40 + a, 2 + b + push * 2]);
    };
  shape(
    cut(
      [[-1, 0], [-5, -22], [-13, -64], [13, -64], [5, -22], [1, 0]],
      true,
      5,
    ).map(tool),
    { fill: ink.spark, w: 1.9 },
  );
  for (let j = 0; j < 6; j++) {
    const a = spin + (j * Math.PI) / 3;
    if (Math.cos(a) > 0.2)
      line(
        cut(
          [
            [Math.sin(a) * 5, -24],
            [Math.sin(a) * 11.5, -59],
          ],
          false,
          4,
        ).map(tool),
        { colour: "#14181c", ...thin },
      );
  }
  shape(
    curve(
      Array.from({ length: 8 }, (_, j) => [Math.cos((j * Math.PI) / 4) * 13, -65 + Math.sin((j * Math.PI) / 4) * 4.5]),
      true,
      3,
    ).map(tool),
    { fill: mix(ink.spark, "#ffffff", 0.25), hatched: false, w: 1.7 },
  );
  // motion marks, where the sketch has them
  MARKS.forEach(([a, b], i) => {
    if (on && (i + n) % 2 === 0)
      faint(push, () => line(cut([a, b], false, 5).map(at0), { colour: ink.muted, w: 1.9, loose: false }));
  });
}
