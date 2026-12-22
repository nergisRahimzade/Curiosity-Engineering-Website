// W3D1-FE: "← All projects" link at the top of /projects/[id], used by the
// page and its loading state, so the way back is always in the same place.
import BackLink from "@/components/BackLink";

export default function BackToProjects() {
  return (
    <BackLink href="/projects">All projects</BackLink>
  );
}
