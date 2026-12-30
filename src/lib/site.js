// Single source of truth for the site name and the main routes.
// The navbar, footer and page titles all read from here, so adding a
// route later is a one-line change.
// Routes follow docs/plan/architecture.md ("Pages and routes"), updated in
// setup/frontend-plan-alignment.

export const site = {
  name: "Curiosity Engineering Club",
  shortName: "Curiosity Engineering",
  description:
    "Projects, events and membership for the Curiosity Engineering Club.",
};

// The logos in Home's banner. PLACEHOLDERS: paste the club's real addresses into href, such as
// "https://www.instagram.com/…" or "mailto:…", and delete the lines the club doesn't use.
export const socials = [
  { logo: "instagram", label: "Instagram", href: "" },
  { logo: "discord", label: "Discord", href: "" },
  { logo: "linkedin", label: "LinkedIn", href: "" },
  { logo: "email", label: "Email", href: "" },
];

// Public pages everyone sees in the navbar.
const publicLinks = [
  { href: "/", label: "Home" },
  { href: "/projects", label: "Projects" },
  { href: "/activities", label: "Activities" },
  { href: "/calendar", label: "Calendar" },
];

// What a visitor sees. "Join" is the plan's /register page.
export const navLinks = [...publicLinks, { href: "/register", label: "Join" }];

const loginLink = { href: "/login", label: "Log in" };

// W2D3-FE: where each role goes after logging in (architecture doc, "Pages
// and routes"). The login page's success button reads this, and the W2D5
// navbar can too. /dashboard is built later in the plan, so until then the
// member link shows the 404 page.
export const roleHome = {
  officer: { href: "/officer", label: "Go to officer home" },
  member: { href: "/dashboard", label: "Go to your dashboard" },
};

// W2D5-FE: the extra links by role (architecture doc, "Pages and routes").
// Officers can lead projects too, and the "Projects I lead" section lives on
// the dashboard, so they get both links.
const dashboardLink = { href: roleHome.member.href, label: "Dashboard" };
export const roleLinks = {
  member: [dashboardLink],
  officer: [dashboardLink, { href: roleHome.officer.href, label: "Officer" }],
};

// The main links for a session from src/lib/session.js, used by the navbar and
// (W6D3-FE) the footer. Only visitors need "Join" and "Log in". While it's still
// loading, only the public pages show, so a member never sees "Join" flash.
export function navLinksFor(session) {
  return session.status === "visitor" ? [...navLinks, loginLink] : publicLinks;
}

// W6D3-FE: the links inside the navbar's "Profile" menu. An unknown role gets
// the member links.
export function profileLinksFor(session) {
  if (session.status !== "user") return [];
  return roleLinks[session.user.role] ?? roleLinks.member;
}
