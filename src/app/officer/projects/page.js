// W3D5-FE: Officer project creation and editing, including unpublished projects.
import ContentPage from "@/components/officer/ContentPage";

export const metadata = { title: "Manage projects", robots: { index: false, follow: false } };

export default function ProjectsPage({ searchParams }) {
  return <ContentPage kind="projects" searchParams={searchParams} />;
}
