"use client";
// W6D4-FE: Buttons on public pages that depend on who is logged in. They read the
// same shared session as the navbar, so public pages don't wait for a login check.
// Hiding a button is for looks only: the officer pages and the API check the role.
import Button from "@/components/Button";
import { useSession } from "@/lib/session";
import { roleHome } from "@/lib/site";

// "Join the club" for visitors. Someone logged in gets `children` instead, or nothing.
export function JoinButton({ children = null }) {
  const session = useSession();
  if (session.status === "user") return children;
  return (
    // While we don't know yet, the button keeps its space but can't be seen or
    // pressed, so a member never sees "Join" flash (the navbar does the same).
    <Button href="/register" variant="secondary" className={session.status === "loading" ? "invisible" : ""}>
      Join the club
    </Button>
  );
}

// Home's second button: Join for visitors, your own home page once you're logged in.
export function JoinOrHomeButton() {
  const { user } = useSession();
  const home = roleHome[user?.role] ?? roleHome.member;
  return (
    <JoinButton>
      <Button href={home.href} variant="secondary">{home.label}</Button>
    </JoinButton>
  );
}

// Only officers see this. For empty pages (plan: "plus an action for officers"):
//   <OfficerAction href="/officer/events#editor">Add event</OfficerAction>
export function OfficerAction({ href, className = "", children }) {
  const { user } = useSession();
  if (user?.role !== "officer") return null;
  return <Button href={href} className={className}>{children}</Button>;
}
