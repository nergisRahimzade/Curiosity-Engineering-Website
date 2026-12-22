"use client";
// W6D3-FE: one navbar link, moved out of NavLinks.js so the Profile dropdown can
// use it too.
import Link from "next/link";

// "/projects/abc" should still highlight "Projects".
export function isActive(pathname, href) {
  if (pathname === null) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function NavItem({ href, label, pathname, onNavigate }) {
  const active = isActive(pathname, href);
  return (
    <li>
      <Link
        href={href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        // 44px tall in the phone menu, so it's easy to tap.
        className={`block py-3 text-sm md:py-2 transition-colors motion-reduce:transition-none ${
          active ? "font-medium text-foreground" : "text-muted hover:text-foreground"
        }`}
      >
        {label}
      </Link>
    </li>
  );
}
