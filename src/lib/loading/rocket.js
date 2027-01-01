// Loading sketch 1: a rocket comes down at a slant, straightens, kicks up dust and lands. From Coby's sketch.
import { hash } from "@/lib/opening/pen";
import { curve, cut, ease, lerp, out, part, place, ring, wobble } from "./pen";

// Units: the rocket is 100 tall and stands on 0,0.
const BODY = [[-25, 0], [-25, -22], [-22, -46], [-13, -74], [1, -98], [14, -76], [22, -48], [26, -22], [27, 0]];
const GROUND = [
  [0, 0.05], [0.11, 0.135], [0.19, 0.195], [0.25, 0.32], [0.345, 0.36], [0.4, 0.47], [0.49, 0.62], [0.64, 0.655],
  [0.69, 0.79], [0.84, 0.865], [0.91, 0.93], [0.97, 1],
];
const DOWN = 0.95,
  AGAIN = 2.3; // touches down, and starts over
export function rocket({ line, shape, faint, ink, pose }, time, W, H) {
  const t = time % AGAIN,
    size = 0.92,
    floor = H / 2 + 42,
    mid = W / 2;
  const come = out(part(t, 0, 0.6)),
    sink = ease(part(t, 0.46, DOWN)),
    after = t - DOWN;
  const x = mid + lerp(lerp(-95, -12, come), 0, sink),
    y = lerp(lerp(floor - 78, floor - 24, come), floor, sink);
  const at = place(
    x,
    y,
    size,
    0.3 * (1 - ease(part(t, 0.25, 0.7))),
    1,
    after > 0 ? 1 - 0.05 * wobble(after, 17, 9) : 1,
  );
  // the broken ground line
  const gw = 230,
    gx = mid - gw / 2,
    drawn = part(time, -0.1, 0.35);
  for (const [a, b] of GROUND)
    if (drawn > a)
      line(
        cut(
          [
            [gx + a * gw, floor + 2],
            [gx + Math.min(b, drawn) * gw, floor + 2],
          ],
          false,
          8,
        ),
        { colour: ink.muted, w: 1.9, loose: false },
      );
  // the rocket fades in each time round and out again at the end
  faint(ease(part(t, 0, 0.25)) * (1 - ease(part(t, AGAIN - 0.3, AGAIN - 0.05))), () => {
    // the flame is a scribble, as sketched
    const room = (floor - y) / size - 2;
    if (room > 8) {
      const d = (v) => Math.min(v * (0.8 + hash(pose, v) * 0.4), Math.max(room, 4));
      shape(
        curve(
          [
            [-19, 1],
            [-15, d(20)],
            [-9, 9],
            [-4, d(28)],
            [2, 10],
            [7, d(25)],
            [12, 9],
            [18, d(17)],
            [21, 1],
          ],
          true,
          3,
        ).map(at),
        { fill: ink.spark, w: 1.7, dark: 0.3 },
      );
    }
    // two or three curls of dust on each side
    const blow = part(t, 0.55, 1.3);
    if (blow > 0)
      faint(1 - ease(part(t, 1, 1.3)), () => {
        for (const side of [-1, 1])
          for (let i = 0; i < 3; i++) {
            const r = size * (4 + 3 * hash(i, side + 4)),
              px = mid + side * size * (30 + out(blow) * (8 + i * 15)),
              py = floor - r * 0.6;
            line(
              curve(
                [[-1.5, 0.6], [-0.9, -0.5], [0.1, -0.9], [0.9, -0.2], [0.5, 0.5], [-0.1, 0.2]].map(([a, b]) => [px + side * a * r, py + b * r]),
                false,
                4,
              ),
              { colour: ink.muted, w: 1.6, loose: false },
            );
          }
      });
    shape(cut(BODY.slice(0, 1).concat(curve(BODY.slice(1, -1), false, 5), BODY.slice(-1)), true, 2).map(at), {
      fill: ink.accent,
      dark: 0.58,
    });
    shape(
      curve(
        [[-14, -71], [-7, -85], [1, -98], [9, -86], [14.5, -73], [0, -68]],
        true,
        4,
      ).map(at),
      { fill: ink.spark, w: 1.9 },
    );
    shape(ring(1, -48, 7).map(at), { w: 1.7, loose: false });
  });
}
