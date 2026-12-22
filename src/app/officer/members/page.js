// W5D1-FE: /officer/members, the officer members page (architecture, "Pages and
// routes": "Member list, change roles, set project leads").
//
// Runs on SAMPLE DATA until the members and roles API exists (W5D4-BE).
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Button from "@/components/Button";
import Container from "@/components/Container";
import { OfficerDenied } from "@/components/officer/ContentPage";
import MembersManager from "@/components/officer/MembersManager";
import { getOfficerMembers } from "@/lib/officer-members";

export const metadata = { title: "Manage members", robots: { index: false, follow: false } };

export default function MembersPage() {
  return (
    <Container as="section" className="py-16">
      <Button href="/officer" variant="ghost" size="sm" className="-ml-3">Officer home</Button>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">Members</h1>
      {/* Everything that depends on who's asking streams in (cacheComponents). */}
      <Suspense fallback={<p role="status" className="mt-8 text-muted">Loading members…</p>}>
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
      <p className="mt-3 max-w-prose text-muted">See everyone with an account, change club roles and set project leads.</p>
      {/* Remove with sample-members.js once the real API is connected. */}
      <p className="mt-6 max-w-prose rounded-lg border border-line bg-line/40 px-4 py-3 text-sm">
        <strong className="font-semibold">Sample data.</strong> These people aren&apos;t real, and changes disappear when you reload the page.
      </p>
      <MembersManager initialMembers={result.members} initialProjects={result.projects} />
    </>
  );
}
