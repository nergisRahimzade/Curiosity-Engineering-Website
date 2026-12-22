"use client";

// The navbar's links. W2D5-FE: the list depends on who is logged in
// (src/lib/session.js): visitors get "Join" and "Log in". W6D3-FE: anyone logged
// in gets a "Profile" dropdown instead (ProfileMenu.js).

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import NavItem from "@/components/NavItem";
import ProfileMenu from "@/components/ProfileMenu";
import { loadingSession, recheckIfFailed, useSession } from "@/lib/session";
import { navLinksFor } from "@/lib/site";

// Draws the list for a given path and session. With no session (the
// navbar's Suspense fallback), it shows the public links only. `children` go at
// the end: the Profile dropdown on wide screens, its links in the phone menu.
export function NavLinkList({ pathname = null, session = loadingSession, onNavigate, children }) {
  return (
    <ul className="flex flex-col md:flex-row md:items-center md:gap-6">
      {navLinksFor(session).map((link) => (
        <NavItem key={link.href} {...link} pathname={pathname} onNavigate={onNavigate} />
      ))}
      {children}
    </ul>
  );
}

// Reads the current path (to mark the active link) and the session. Kept in
// its own client component so the rest of the navbar stays a server component.
export default function NavLinks() {
  const pathname = usePathname();
  const session = useSession();
  // Opening another page retries a session check that failed (Codex review, PR #21).
  useEffect(() => {
    recheckIfFailed();
  }, [pathname]);
  return (
    <NavLinkList pathname={pathname} session={session}>
      {session.status === "user" && (
        <li>
          <ProfileMenu pathname={pathname} session={session} />
        </li>
      )}
    </NavLinkList>
  );
}
