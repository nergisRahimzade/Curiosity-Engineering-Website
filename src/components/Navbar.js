import { Suspense } from "react";
import Link from "next/link";
import NavLinks, { NavLinkList } from "@/components/NavLinks";
import MobileMenu from "@/components/MobileMenu";
import SessionNotice from "@/components/SessionNotice";
import Container from "@/components/Container";
import ThemeToggle from "@/components/ThemeToggle";

// With cacheComponents on, usePathname() suspends on dynamic routes that
// aren't known at build time (e.g. /projects/[id] later on). The Suspense
// fallback renders the same links without an active state, so the build
// never fails and the navbar never flashes empty.
// W5D3-FE: the inline links start at md (768px). At sm (640px) they wrapped onto
// two lines.
// W2D5-FE: the links change by role; see NavLinks and src/lib/session.js.
export default function Navbar() {
  return (
    <header className="relative border-b border-line">
      <Container className="flex h-16 items-center justify-between">
        {/* The title itself is in the Home page's banner (home/BannerTitle.js). This gear from it leads back there. */}
        <Link href="/" aria-label="Curiosity Engineering home" className="-ml-2 p-2 text-accent">
          <GearMark />
        </Link>

        <div className="flex items-center gap-2 md:gap-6">
          <nav aria-label="Main" className="hidden md:block">
            <Suspense fallback={<NavLinkList />}>
              <NavLinks />
            </Suspense>
          </nav>
          <ThemeToggle />
          <Suspense fallback={null}>
            <MobileMenu />
          </Suspense>
        </div>
      </Container>

      {/* W2D5-FE: announces "You're logged out." and shows logout errors. */}
      <SessionNotice />
    </header>
  );
}

function GearMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="drawn-edges size-7 fill-current [fill-rule:evenodd]">
      <path d="M21.0 10.4L23.1 10.9L23.1 13.1L21.0 13.6L20.4 15.5L22.0 17.1L20.8 18.9L18.7 18.2L17.1 19.5L17.6 21.7L15.6 22.6L14.3 20.8L12.3 21.1L11.5 23.2L9.3 22.9L9.2 20.7L7.3 19.8L5.5 21.1L3.9 19.7L5.0 17.8L3.8 16.0L1.6 16.2L1.0 14.1L3.0 13.0L3.0 11.0L1.0 9.9L1.6 7.8L3.8 8.0L5.0 6.2L3.9 4.3L5.5 2.9L7.3 4.2L9.2 3.3L9.3 1.1L11.5 0.8L12.3 2.9L14.3 3.2L15.6 1.4L17.6 2.3L17.1 4.5L18.7 5.8L20.8 5.1L22.0 6.9L20.4 8.5ZM14.0 12.0a2 2 0 1 0 -4.0 0a2 2 0 1 0 4.0 0ZM19.2 12.0a1.6 1.6 0 1 0 -3.2 0a1.6 1.6 0 1 0 3.2 0ZM15.3 17.3a1.6 1.6 0 1 0 -3.2 0a1.6 1.6 0 1 0 3.2 0ZM9.1 15.3a1.6 1.6 0 1 0 -3.2 0a1.6 1.6 0 1 0 3.2 0ZM9.1 8.7a1.6 1.6 0 1 0 -3.2 0a1.6 1.6 0 1 0 3.2 0ZM15.3 6.7a1.6 1.6 0 1 0 -3.2 0a1.6 1.6 0 1 0 3.2 0Z" />
    </svg>
  );
}
