"use client";
// W6D3-FE: the footer's links. "Join" and "Log in" are only for people who
// aren't logged in. It reads the same shared session as the navbar, so this
// doesn't send another request.
import Link from "next/link";
import { useSession } from "@/lib/session";
import { navLinksFor } from "@/lib/site";

export default function FooterLinks() {
  const session = useSession();
  return (
    <ul className="flex flex-wrap gap-x-6 sm:gap-y-2">
      {navLinksFor(session).map(({ href, label }) => (
        <li key={href}>
          <Link href={href} className="inline-block py-3 sm:py-1 hover:text-foreground">
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
