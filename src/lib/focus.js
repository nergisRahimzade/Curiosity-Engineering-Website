// W6D1-FE: Keeps keyboard users from losing their place. When the button or link
// they just used disappears, the browser forgets where they were, and the next Tab
// can start somewhere far away. Browser-only: call it from an effect or a click.

// If nothing on screen has focus any more, put it on <main> (the skip link's
// target), so the next Tab starts at the top of the page's content.
export function focusMainIfLost() {
  // Wait for the browser to draw the change, so we see what really has focus.
  requestAnimationFrame(() => {
    const current = document.activeElement;
    // checkVisibility: Next keeps the page you left in the document, but hidden.
    if (current && current !== document.body && current.checkVisibility()) return;
    // preventScroll: Next (or the Back button) already picked the scroll position.
    document.getElementById("main")?.focus({ preventScroll: true });
  });
}
