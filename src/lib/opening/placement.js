// Where the words sit inside the banner's title box, as shares of the box's width. The space around them is for
// the gears. Shared by BannerTitle.js, which draws there, and OpeningAnimation.js, which lands there.
export const BOX = { height: 0.9, x: 0.049, y: 0.105, w: 0.886 };

// The opening starts to move at HOLD seconds after the title is finished, and FLIGHT seconds later it lands.
export const HOLD = 0.12;
export const FLIGHT = 0.8;

// Sent on `window` when the opening is over (or skipped), so the banner's title takes over.
export const OPENING_OVER = "opening-over";

// The palette as the title needs it. globals.css has to give these four as hex colours (#rrggbb).
export function titleColors() {
  const styles = getComputedStyle(document.documentElement);
  const read = (name) => styles.getPropertyValue(name).trim();
  return {
    background: read("--background"),
    foreground: read("--foreground"),
    accent: read("--accent"),
    blueprint: read("--blueprint"),
  };
}
