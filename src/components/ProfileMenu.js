"use client";
// W6D3-FE: The navbar's "Profile" dropdown, for anyone who is logged in. It holds
// Dashboard, Officer (officers only) and "Log out". It takes the place of "Join"
// and "Log in" (Nergis's decision, see docs/handoffs/W6D3-frontend.md).
//
// The phone menu is already a dropdown, so it shows <ProfileItems> directly
// instead of a menu inside a menu.

import LogoutButton from "@/components/LogoutButton";
import NavItem, { isActive } from "@/components/NavItem";
import { useMenu } from "@/components/useMenu";
import { profileLinksFor } from "@/lib/site";

export function ProfileItems({ pathname, session, onNavigate }) {
  if (session.status !== "user") return null;
  return (
    <>
      {profileLinksFor(session).map((link) => (
        <NavItem key={link.href} {...link} pathname={pathname} onNavigate={onNavigate} />
      ))}
      <li>
        <LogoutButton onLoggedOut={onNavigate} />
      </li>
    </>
  );
}

export default function ProfileMenu({ pathname, session }) {
  const { open, toggle, closeAfterChoice, menuRef, buttonRef } = useMenu();
  // The page you're on is hidden inside the closed menu, so the button shows it.
  const active = profileLinksFor(session).some(({ href }) => isActive(pathname, href));

  return (
    <div ref={menuRef} className="relative">
      {/* A plain button and list, not role="menu": that role promises arrow keys,
          and these are ordinary links you reach with Tab. */}
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="profile-nav"
        onClick={toggle}
        className={`flex items-center gap-1.5 py-2 text-sm transition-colors motion-reduce:transition-none ${
          active || open ? "font-medium text-foreground" : "text-muted hover:text-foreground"
        }`}
      >
        Profile
        <svg
          aria-hidden="true"
          viewBox="0 0 12 12"
          className={`size-3 fill-none stroke-current stroke-[1.5] ${open ? "rotate-180" : ""}`}
        >
          <path d="M2.5 4.5 6 8l3.5-3.5" />
        </svg>
      </button>

      {open && (
        <ul
          id="profile-nav"
          className="absolute top-full right-0 z-10 mt-4 min-w-44 rounded-md border border-line bg-background px-4 py-2"
        >
          <ProfileItems pathname={pathname} session={session} onNavigate={closeAfterChoice} />
        </ul>
      )}
    </div>
  );
}
