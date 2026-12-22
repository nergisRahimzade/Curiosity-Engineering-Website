// W6D1-FE: Keeps keyboard users from losing their place. When the button or link
// they just used disappears, the browser forgets where they were, and the next Tab
// can start somewhere far away. Browser-only: call it from an effect or a click.

// W6D3-FE: true if the element is shown. Next keeps the page you left in the
// document, but hidden, and a hidden element has no boxes. checkVisibility() would
// say the same, but Safari only has it since 17.4, and Next 16 supports 16.4 and up.
export function isShown(element) {
  return element.getClientRects().length > 0;
}

// If nothing on screen has focus any more, put it on <main> (the skip link's
// target), so the next Tab starts at the top of the page's content.
export function focusMainIfLost() {
  // Wait for the browser to draw the change, so we see what really has focus.
  requestAnimationFrame(() => {
    const current = document.activeElement;
    if (current && current !== document.body && isShown(current)) return;
    // preventScroll: Next (or the Back button) already picked the scroll position.
    document.getElementById("main")?.focus({ preventScroll: true });
  });
}
