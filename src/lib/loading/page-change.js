// Tells the page that a link was followed, so the loading sketch can count how long the next page takes.
// src/instrumentation-client.js sends it; components/PageLoading.js listens.
export const PAGE_CHANGE = "page-change";

export function announcePageChange(url) {
  const { pathname } = new URL(url, window.location.href);
  window.dispatchEvent(new CustomEvent(PAGE_CHANGE, { detail: pathname }));
}

// Seconds of waiting before a sketch appears. Pages that arrive sooner never show one. Coby wants them only when
// loading is slow (2026-12-31). The same number is in the `loading-sketch` rules in globals.css.
export const WAIT = 0.4;
