"use client";

// The navbar button that switches between dark and light mode. Not a plan task; Coby asked for
// both modes on 2026-12-23. The choice is remembered by src/lib/theme.js.
import { useSyncExternalStore } from "react";
import { getTheme, onThemeChange, setTheme } from "@/lib/theme";

export default function ThemeToggle() {
  // The server doesn't know the visitor's choice, so it always draws the button for dark mode.
  const theme = useSyncExternalStore(onThemeChange, getTheme, () => "dark");
  const next = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} mode`}
      // 44px, so it's easy to tap.
      className="inline-flex size-11 items-center md:-mr-3 justify-center text-accent transition-colors hover:text-foreground motion-reduce:transition-none"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="drawn-edges size-5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
      >
        {theme === "dark" ? (
          <path d="M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 1.5v2.5M12 20v2.5M1.5 12H4M20 12h2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8" />
        ) : (
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        )}
      </svg>
    </button>
  );
}
