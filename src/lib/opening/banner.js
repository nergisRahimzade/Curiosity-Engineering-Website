// The title in Home's banner: one line on a wide screen, two stacked lines on a phone, without the gears.
// It uses the same letters and pen as the opening animation (title.js).
import LINES from "./glyphs.json";
import { size, sketch, trace } from "./pen";
import { GAP, pageLook } from "./title";

export const SPACE = 0.46; // between two words on one line, as a share of the letters' height
export const EDGE = 14; // pixels of canvas around the letters, for the pen lines that stick out

/* Where each word goes inside a box of this size: { x, top, w, h }. The box's shape comes from the CSS in
   globals.css (.banner-title), and tells us which of the two layouts it is. */
export function wordPlaces(width, height) {
  if (width > height * 4) {
    let x = 0;
    return LINES.map((line) => {
      const place = { x, top: 0, w: line.w * height, h: height };
      x += place.w + SPACE * height;
      return place;
    });
  }
  let top = 0;
  return LINES.map((line) => {
    const place = { x: 0, top, w: width, h: width / line.w };
    top += place.h + GAP * width;
    return place;
  });
}

/* Gets the title ready on a canvas that is EDGE pixels larger than its box on every side, and returns
   draw(seconds). The pen redraws it 8 times a second. */
export function createBannerTitle(canvas, { width, height, colors }) {
  const lines = wordPlaces(width, height).map((place, i) => ({ place, letters: LINES[i].g }));
  return createDrawing(canvas, { width, height, colors, lines, penWidth: width > height * 4 ? 320 : width });
}

/* Draws words in the title's pen. `lines` holds { place, letters }; also used by page-title.js. */
export function createDrawing(canvas, { width, height, colors, lines, penWidth }) {
  const c = canvas.getContext("2d");
  const look = pageLook(colors);
  const W = width + EDGE * 2;
  const H = height + EDGE * 2;
  const words = lines.map(({ place, letters }) => {
    const x = place.x + EDGE;
    const top = place.top + EDGE;
    return {
      box: [x - 4, top - 4, place.w + 8, place.h + 8],
      glyphs: letters.map((shapes) =>
        shapes.map((points) => points.map(([u, v]) => [x + u * place.h, top + place.h + v * place.h])),
      ),
    };
  });
  // How thick the pen is and how much it shakes, set by how large the letters are.
  const scale = { w: penWidth };
  const shake = Math.min(5.5, Math.max(1.9, scale.w * 0.0075));

  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  size(c, W, H);

  return function draw(seconds) {
    const seed = Math.floor(seconds * 8);
    c.clearRect(0, 0, W, H);
    for (const { box, glyphs } of words)
      sketch(c, (sd, amp) => trace(c, glyphs, amp, sd), box, look.face, look, scale, seed, shake);
  };
}
