// The hand-drawn look of the opening animation: wobbly lines, hatching and rough strokes.
// No canvas is created here; every function draws on the one it's given (c).

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g);
  return (
    (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) +
    (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v -
    0.5
  );
}

export function size(ctx, w, h) {
  const r = Math.min(2, devicePixelRatio || 1);
  ctx.canvas.width = Math.round(w * r);
  ctx.canvas.height = Math.round(h * r);
  ctx.setTransform(r, 0, 0, r, 0, 0);
}

export function trace(c, glyphs, amp, seed) {
  // glyph outline drawn by an unsteady hand
  c.beginPath();
  for (const g of glyphs)
    for (const ct of g) {
      let first = true,
        lx,
        ly;
      for (const [x, y] of ct) {
        const n = first ? 1 : Math.max(1, Math.ceil(Math.hypot(x - lx, y - ly) / 16));
        for (let k = 1; k <= n; k++) {
          const px = first ? x : lx + ((x - lx) * k) / n,
            py = first ? y : ly + ((y - ly) * k) / n;
          const qx = px + noise(px * 0.04 + seed * 7.3, py * 0.04) * amp,
            qy = py + noise(px * 0.04, py * 0.04 + seed * 5.1 + 40) * amp;
          first ? c.moveTo(qx, qy) : c.lineTo(qx, qy);
          first = false;
        }
        lx = x;
        ly = y;
      }
      c.closePath();
    }
}
export const wob = (L) => clamp(L.w * 0.0075, 2, 5.5);

/* ---------- the pen ----------
   Flat fill, broken hatching for shade, then the outline gone over twice. */
// `step`: how long each bit of a stroke is. Small drawings (src/lib/loading/) use a shorter one.
export function hatch(c, x, y, w, h, gap, slope, seed, step = 9) {
  c.beginPath();
  for (let i = -h * Math.abs(slope); i < w + h * Math.abs(slope); i += gap) {
    let on = false;
    for (let v = 0; v <= h; v += step) {
      const px = x + i + v * slope + noise(i * 0.7 + seed, v * 0.03) * gap * 0.9;
      if (noise(i * 3.1 + seed * 2.3, v * 0.04) > -0.16) {
        on ? c.lineTo(px, y + v) : c.moveTo(px, y + v);
        on = true;
      } else on = false;
    }
  }
  c.stroke();
}
/* Leaves a thin gap round the path just made, so shapes behind it don't touch it. A look with a `bg` paints
   the gap in that colour; without one the gap is cut out, so any page background shows through. */
export function clearRound(c, look, L) {
  c.save();
  c.lineJoin = "round";
  c.lineWidth = 6 * clamp(L.w / 600, 0.62, 1.3);
  if (look.bg) c.strokeStyle = look.bg;
  else c.globalCompositeOperation = "destination-out";
  c.stroke();
  c.restore();
}
export function sketch(c, path, box, fill, look, L, seed, amp) {
  const [x, y, w, h] = box,
    u = clamp(L.w / 600, 0.62, 1.3);
  c.lineJoin = c.lineCap = "round";
  path(seed, amp);
  clearRound(c, look, L); // clear space round the shape
  c.fillStyle = fill;
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = look.hatch;
  c.lineWidth = 1 * u;
  c.globalAlpha = 0.55;
  hatch(c, x, y, w, h, 7 * u, 0.8, seed);
  c.globalAlpha = 0.85;
  hatch(c, x, y + h * 0.62, w, h * 0.38, 5 * u, -0.7, seed + 3);
  c.restore();
  c.strokeStyle = look.ink;
  c.lineWidth = 1.7 * u;
  path(seed, amp);
  c.stroke();
  c.strokeStyle = look.loose;
  c.lineWidth = 1.1 * u;
  c.globalAlpha = 0.8;
  path(seed + 31, amp * 2.1);
  c.stroke();
  c.globalAlpha = 1;
}

/* ---------- construction lines ---------- */
/* A line is cut into short pieces so it can wobble. It is drawn in two to four pulls of the pen, of uneven
   length, with a stop after each. A pull always runs ahead of steady speed, so branches never leave before it. */
export const measure = (raw, t0, d) => {
  const pts = [raw[0]],
    len = [0],
    id = raw[0][0] * 0.37 + raw[raw.length - 1][0] * 0.11 + raw[raw.length - 1][1] * 0.53,
    n = 2 + Math.floor(hash(id, 1) * 3),
    stops = [];
  for (let q = 1; q < raw.length; q++) {
    const [x0, y0] = raw[q - 1],
      [x1, y1] = raw[q],
      l = Math.hypot(x1 - x0, y1 - y0),
      m = Math.max(1, Math.ceil(l / 13)),
      base = len[len.length - 1];
    for (let i = 1; i <= m; i++) {
      pts.push([x0 + ((x1 - x0) * i) / m, y0 + ((y1 - y0) * i) / m]);
      len.push(base + (l * i) / m);
    }
  }
  for (let i = 1; i < n; i++) stops.push((i + (hash(id, i + 5) - 0.5) * 0.8) / n);
  return { pts, len, t0, d, id, stops: [0, ...stops, 1] };
};
export function pull(k, u) {
  if (u >= 1) return 1;
  let i = 1;
  while (k.stops[i] <= u) i++;
  const a = k.stops[i - 1],
    b = k.stops[i];
  return a + (b - a) * Math.min(1, ((u - a) / (b - a)) * 2.6);
}
export function grow(c, list, t, seed, rough, gaps) {
  // add the part of each line drawn by time t, in an unsteady hand
  const at = ([x, y]) => [
    x + noise(x * 0.055 + seed * 7.3, y * 0.055) * rough,
    y + noise(x * 0.055, y * 0.055 + seed * 5.1 + 40) * rough,
  ];
  c.beginPath();
  for (const k of list) {
    const v = (t - k.t0) / k.d;
    if (v <= 0) continue;
    const stop = k.len[k.len.length - 1] * pull(k, v);
    let down = false;
    for (let q = 1; q < k.pts.length && k.len[q - 1] < stop; q++) {
      if (gaps && noise(q * 0.45 + k.id, seed * 1.7) > 0.12) {
        down = false;
        continue;
      } // the pen lifts now and then
      const a = k.pts[q - 1],
        b = k.pts[q],
        f = Math.min(1, (stop - k.len[q - 1]) / (k.len[q] - k.len[q - 1] || 1));
      if (!down) {
        c.moveTo(...at(a));
        down = true;
      }
      c.lineTo(...at([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]));
    }
  }
}
export function scratch(c, list, t, seed, thin, L) {
  // each line is gone over twice, the second time loosely
  const u = clamp(L.w * 0.009, 2.6, 6);
  c.lineWidth = thin;
  grow(c, list, t, seed, u);
  c.stroke();
  c.lineWidth = thin * 0.7;
  c.globalAlpha = 0.7;
  grow(c, list, t - 0.03, seed + 17, u * 2, true);
  c.stroke();
  c.globalAlpha = 1;
}
