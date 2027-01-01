// Loading state for /projects/[id]. Added in W3D1-FE.
// Shown while the page reads the project. The back link is real, so a
// keyboard user can leave straight away.
import PageBanner from "@/components/PageBanner";
import BackToProjects from "@/components/projects/BackToProjects";

export default function ProjectLoading() {
  return (
    <PageBanner above={<BackToProjects />}>
      <span role="status" className="block">
        <span className="sr-only">Loading project…</span>
        <span aria-hidden="true" className="mx-auto block h-10 w-3/4 animate-pulse rounded-md bg-line/60 motion-reduce:animate-none" />
        <span aria-hidden="true" className="mx-auto mt-6 block h-5 w-40 animate-pulse rounded-md bg-line/60 motion-reduce:animate-none" />
      </span>
    </PageBanner>
  );
}
