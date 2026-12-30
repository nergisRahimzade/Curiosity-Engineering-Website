// W5D1-FE: /officer/members, the officer members page (architecture, "Pages and
// routes": "Member list, change roles, set project leads").
//
// Real data: reads through officer-members.js, saves through the members and
// roles API (W5D1-BE) and the project members API (W3D2-BE). Frontend 3 added
// the "Add someone to a project" form.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import Container from "@/components/Container";
import LoadingState from "@/components/LoadingState";
import { OfficerDenied } from "@/components/officer/ContentPage";
import MembersManager from "@/components/officer/MembersManager";
import { getOfficerMembers } from "@/lib/officer-members";

export const metadata = { title: "Manage members", robots: { index: false, follow: false } };

export default function MembersPage() {
  return (
    <Container as="section" spacing="page">
      <BackLink href="/officer">Officer home</BackLink>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">Members</h1>
      {/* Everything that depends on who's asking streams in (cacheComponents). */}
      <Suspense fallback={<LoadingState label="Loading members…" />}>
        <Content />
      </Suspense>
    </Container>
  );
}

async function Content() {
  const result = await getOfficerMembers();
  if (result.status === 401) redirect("/login");
  if (result.status === 403) return <OfficerDenied />;
  return (
    <>
      <p className="mt-4 max-w-prose text-muted">See everyone with an account, change club roles, add people to projects and set project leads.</p>
      <MembersManager viewerId={result.viewerId} members={result.members} projects={result.projects} />
    </>
  );
}
