// Projects list page (/projects). Added in setup; finished in W3D1-FE.
// A server component: the cards are built on the server from projects.js.
import { Suspense } from "react";
import Container from "@/components/Container";
import LoadingState from "@/components/LoadingState";
import PageBanner from "@/components/PageBanner";
import ProjectGrid from "@/components/projects/ProjectGrid";

export const metadata = {
  title: "Projects",
  description: "Past and current projects from the Curiosity Engineering Club.",
};

export default function ProjectsPage() {
  return (
    <>
      <PageBanner title="Projects">What club members have built, tested and taken to competitions. Open a project to read more about it.</PageBanner>
      <Container as="section" className="py-14 sm:py-20">
        <Suspense fallback={<LoadingState label="Loading projects…" className="" />}>
          <ProjectGrid />
        </Suspense>
      </Container>
    </>
  );
}
