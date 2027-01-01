// The titles of the other pages (PageTitle.js), in the same letters and pen as Home's title.
// A file of its own, so Home doesn't download the whole alphabet. alphabet.json holds the outlines of Big Shoulders
// Display Black (SIL Open Font License) at height 1: l and r are a letter's left and right edge, a is its step to the next.
import ALPHABET from "./alphabet.json";
import { SPACE, createDrawing } from "./banner";

/* One line of any words made of A to Z, for the titles of the other pages (PageTitle.js).
   `w` is the line's width as a share of its height. */
export function spell(text) {
  let x = 0;
  let end = 0;
  const g = [];
  for (const letter of text.toUpperCase()) {
    const shape = ALPHABET[letter];
    if (!shape) {
      x += SPACE - 0.1;
      continue;
    }
    if (!g.length) x = -shape.l;
    const at = x;
    g.push(shape.c.map((points) => points.map(([u, v]) => [at + u, v])));
    end = x + shape.r;
    x += shape.a;
  }
  return { w: end, g };
}
export function createPageTitle(canvas, { text, width, height, colors }) {
  const lines = [{ place: { x: 0, top: 0, w: width, h: height }, letters: spell(text).g }];
  return createDrawing(canvas, { width, height, colors, lines, penWidth: 320 });
}
