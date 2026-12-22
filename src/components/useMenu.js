"use client";
// W6D3-FE: Opening and closing for the navbar's two menus: the phone menu and the
// Profile dropdown. Both cover part of the page, so they close by themselves on
// Esc, on a click outside, and when focus moves past the last link (W5D5-FE).
//
// Put menuRef on the element that holds the button and the list, and buttonRef
// on the button.

import { useEffect, useRef, useState } from "react";

export function useMenu() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event) {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    }
    function closeIfOutside(event) {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", closeIfOutside);
    document.addEventListener("pointerdown", closeIfOutside);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", closeIfOutside);
      document.removeEventListener("pointerdown", closeIfOutside);
    };
  }, [open]);

  // W6D1-FE: the link just used disappears with the menu, so focus goes back to
  // the button. Without this the next Tab landed in the footer.
  function closeAfterChoice() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  return { open, toggle: () => setOpen((value) => !value), closeAfterChoice, menuRef, buttonRef };
}
