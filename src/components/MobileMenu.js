"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { NavLinkList } from "@/components/NavLinks";
import { useSession } from "@/lib/session";

// Small-screen menu: a single toggle button that reveals the nav links.
// Hidden from md (768px) up, where the inline links take over.
export default function MobileMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // W2D5-FE: same links by role as the desktop navbar (one shared request).
  const session = useSession();
  const menuRef = useRef(null);
  const buttonRef = useRef(null);

  // W5D5-FE: Esc closes the menu, and so does tabbing past its last link.
  // It covers the top of the page, so left open it hid what had focus.
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event) {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    }
    function onFocusIn(event) {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [open]);

  // W6D1-FE: the link just used disappears with the menu. Without this the next
  // Tab landed in the footer.
  function closeAfterChoice() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  return (
    <div ref={menuRef} className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav"
        onClick={() => setOpen((v) => !v)}
        // 44px tall so it's easy to tap (plan: at least 24px, ideally 44px).
        // The negative margin keeps the text lined up with the page edge.
        className="-mr-3 inline-flex h-11 items-center px-3 text-sm font-medium text-foreground"
      >
        {open ? "Close" : "Menu"}
      </button>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Main"
          className="absolute inset-x-0 top-full z-10 border-b border-line bg-background px-6 pb-4"
        >
          <NavLinkList
            pathname={pathname}
            session={session}
            onNavigate={closeAfterChoice}
          />
        </nav>
      )}
    </div>
  );
}
