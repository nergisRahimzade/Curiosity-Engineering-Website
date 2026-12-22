"use client";

import { usePathname } from "next/navigation";
import { NavLinkList } from "@/components/NavLinks";
import { ProfileItems } from "@/components/ProfileMenu";
import { useMenu } from "@/components/useMenu";
import { useSession } from "@/lib/session";

// Small-screen menu: a single toggle button that reveals the nav links.
// Hidden from md (768px) up, where the inline links take over.
export default function MobileMenu() {
  const pathname = usePathname();
  // W2D5-FE: same links by role as the desktop navbar (one shared request).
  const session = useSession();
  // Esc, a tap outside or tabbing past the last link closes it.
  const { open, toggle, closeAfterChoice, menuRef, buttonRef } = useMenu();

  return (
    <div ref={menuRef} className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav"
        onClick={toggle}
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
          >
            <ProfileItems pathname={pathname} session={session} onNavigate={closeAfterChoice} />
          </NavLinkList>
        </nav>
      )}
    </div>
  );
}
