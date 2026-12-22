"use client";
// W6D4-FE: A note above the log in and register forms for someone who is already
// logged in, for example after pressing Back. The form stays: they may want to
// switch accounts.
import Link from "next/link";
import { useSession } from "@/lib/session";
import { roleHome } from "@/lib/site";

export default function AlreadyLoggedIn() {
  const { user } = useSession();
  if (!user) return null;
  const home = roleHome[user.role] ?? roleHome.member;
  return (
    <p className="mt-8 rounded-md bg-line/40 px-4 py-3 text-sm break-words">
      You&apos;re already logged in as <span className="font-medium">{user.email}</span>.{" "}
      <Link href={home.href} className="font-medium text-accent underline underline-offset-4 hover:text-accent-hover">
        {home.label}
      </Link>
    </p>
  );
}
