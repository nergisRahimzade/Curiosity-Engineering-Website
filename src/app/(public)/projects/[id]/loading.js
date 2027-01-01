// Loading state for /projects/[id]. Added in W3D1-FE.
// Shown while the page reads the project. The back link is real, so a
// keyboard user can leave straight away.
import Container from "@/components/Container";
import LoadingState from "@/components/LoadingState";
import BackToProjects from "@/components/projects/BackToProjects";

export default function ProjectLoading() {
  return (
    <Container className="pt-6">
      <BackToProjects />
      <LoadingState label="Loading project…" />
    </Container>
  );
}
