// The top of every public page except Home: the page's name as a drawn title, one sentence, faint map lines and the
// dashed line. Home's own, larger one is home/Banner.js. The rules are in docs/style-guide.md.
//
//   <PageBanner title="Projects">What club members have built.</PageBanner>
//   <PageBanner title={project.title} plain above={<BackLink … />}>…</PageBanner>
//
// `plain` uses the light section lettering: for names people type in, which can be long or hold any character.
import Container from "@/components/Container";
import PageTitle from "@/components/PageTitle";

export default function PageBanner({ title, plain = false, above, children }) {
  return (
    <header className={`page-banner relative pb-14 text-center ${above ? "pt-6" : "pt-12"}`}>
      <div aria-hidden="true" className="map-lines absolute inset-0" />
      <Container className="relative">
        {above && <div className="mb-6 text-left">{above}</div>}
        {/* No title yet while a project loads (projects/[id]/loading.js). */}
        {!title ? null : plain ? (
          <h1 className="light-heading text-balance">
            {title}
          </h1>
        ) : (
          <PageTitle>{title}</PageTitle>
        )}
        {children && (
          <div className="mx-auto mt-6 max-w-[30rem] text-[1.1875rem] leading-relaxed font-light text-balance text-heading">
            {children}
          </div>
        )}
      </Container>
      <div aria-hidden="true" className="dashed-line absolute inset-x-0 bottom-0 h-2.5" />
    </header>
  );
}
