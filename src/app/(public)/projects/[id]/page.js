// Project detail page (/projects/[id]). Added in W3D1-FE.
// A server component: it reads the project through projects.js on the
// server. Only public fields are shown; a missing, private, archived or
// badly formed id all show the same "Project not found" page.
import Image from "next/image";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import PageBanner from "@/components/PageBanner";
import BackToProjects from "@/components/projects/BackToProjects";
import {
  ProjectStatus,
} from "@/components/projects/ProjectGrid";
import {
  formatMonth,
  getPublicProject,
  parseProjectId,
} from "@/lib/projects";

// W3D1-BE: React.cache shares this read between metadata and page in one render.
async function findProject(params) {
  const { id } = await params;
  const projectId = parseProjectId(id);
  if (!projectId) return null; // "abc", "0", an old text slug...
  return getPublicProject(projectId);
}

// The browser tab shows the project's name. The same title is used for
// missing and private projects, so it gives nothing away.
export async function generateMetadata({ params }) {
  const project = await findProject(params);
  if (!project) return { title: "Project not found" };
  return { title: project.title, description: project.summary };
}

// params is a Promise in Next 16. loading.js shows a skeleton while this
// waits. A database error throws on purpose and reaches ../error.js.
export default async function ProjectPage({ params }) {
  const project = await findProject(params);
  if (!project) notFound(); // shows ./not-found.js

  return (
    <article>
      <PageBanner title={project.title} plain above={<BackToProjects />}>
        {(project.statusLabel || project.dateLabel) && (
          <span className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm font-normal text-muted">
            {project.statusLabel && <ProjectStatus label={project.statusLabel} />}
            <ProjectDates project={project} />
          </span>
        )}
      </PageBanner>
      <Container size="narrow" className="py-14 sm:py-20">
        {project.imageUrl && (
          <div className="overflow-hidden rounded-lg border border-line bg-line">
            {/* The schema has no alt-text column yet, so the alt names the
                project. Ask backend for one when uploads land (W3D3). */}
            <Image
              unoptimized // W3D3-BE: delivery checks visibility on every request.
              src={project.imageUrl}
              alt={`Photo of the ${project.title} project`}
              width={1200}
              height={900}
              sizes="(min-width: 672px) 624px, 100vw"
              priority
              className="block h-auto w-full"
            />
          </div>
        )}

        {project.summary && (
          <p className="mt-8 text-base leading-7 first:mt-0">{project.summary}</p>
        )}
      </Container>
    </article>
  );
}

// "Mar 2026 – May 2026" with each date in a <time> tag, so assistive tech
// and search engines get the exact date.
function ProjectDates({ project: p }) {
  const start = p.startDate && (
    <time dateTime={p.startDate}>{formatMonth(p.startDate)}</time>
  );
  const end = p.endDate && (
    <time dateTime={p.endDate}>{formatMonth(p.endDate)}</time>
  );
  if (start && end) {
    return (
      <span>
        {start} – {end}
      </span>
    );
  }
  if (start) return <span>Since {start}</span>;
  if (end) return <span>Ended {end}</span>;
  return null;
}
