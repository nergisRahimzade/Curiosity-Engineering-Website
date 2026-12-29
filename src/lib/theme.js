// Dark and light mode. Dark is the default (Coby's choice, 2026-12-23); a visitor's own choice is kept in their
// browser. The colours themselves are in src/app/globals.css.

// Sent on `window` after the mode changes, for things that can't follow CSS by themselves (the drawn title).
export const THEME_CHANGED = "theme-changed";

// Runs before the first paint (see layout.js), so light-mode visitors never see a dark flash.
export const applySavedTheme = `try {
  if (localStorage.getItem("theme") === "light") document.documentElement.dataset.theme = "light";
} catch (error) {}`;

export const getTheme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

export function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Storage can be blocked. The choice then lasts until the page is reloaded.
  }
  window.dispatchEvent(new Event(THEME_CHANGED));
}

export function onThemeChange(callback) {
  window.addEventListener(THEME_CHANGED, callback);
  return () => window.removeEventListener(THEME_CHANGED, callback);
}
