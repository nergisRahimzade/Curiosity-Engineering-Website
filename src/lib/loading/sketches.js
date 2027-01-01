// Picks and draws the loading sketches. components/LoadingSketch.js puts them on the page.
import { createPen } from "./pen";
import { hand } from "./hand";
import { mask } from "./mask";
import { rocket } from "./rocket";

const SKETCHES = { rocket, mask, hand };
const NAMES = Object.keys(SKETCHES);

// What to show for people who ask their device for less motion: one still moment of each (seconds into the sketch).
export const STILL = { rocket: 1.6, mask: 0, hand: 1.9 };

const POSES = 12; // poses a second, like an animator's drawings

// The sketch being shown now: which one, when it began and when it was last drawn (milliseconds).
let current = { name: null, began: 0, drawn: -Infinity };

// Joins the sketch that's already showing, so that one waiting page doesn't start a new sketch halfway. Otherwise
// it picks one at random, but never the same one twice in a row.
export function joinSketch(now, wait) {
  if (now - current.drawn > 600) {
    const others = NAMES.filter((name) => name !== current.name);
    current = { name: others[Math.floor(Math.random() * others.length)], began: now + wait, drawn: now + wait };
  }
  return current;
}

// Draws one moment of a sketch, `time` in seconds. The canvas takes its size from CSS.
export function drawSketch(canvas, name, time) {
  const styles = getComputedStyle(canvas);
  const colour = (token) => styles.getPropertyValue(`--${token}`).trim();
  // globals.css has to give these as hex colours (#rrggbb).
  const ink = {
    bg: colour("background"),
    fg: colour("foreground"),
    muted: colour("muted"),
    accent: colour("accent"),
    spark: colour("spark"),
    wood: colour("wood"),
    led: colour("led"),
  };
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const sharp = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * sharp); // setting the size also wipes the canvas
  canvas.height = Math.round(height * sharp);
  const c = canvas.getContext("2d");
  c.setTransform(sharp, 0, 0, sharp, 0, 0);

  const pose = poseAt(time);
  const pen = createPen(c, ink, Math.floor(pose / 2) % 97); // new pen lines on every second pose
  SKETCHES[name]({ ...pen, ink, pose }, pose / POSES, width, height);
}

export const poseAt = (time) => Math.max(0, Math.floor(time * POSES));
