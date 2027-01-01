// Club registration (/register), the plan's name for the old /join page.
// W2D2-FE: Register page. The page itself is a server component so it can
// set the tab title; the interactive form lives in RegisterForm.js.
import Container from "@/components/Container";
import PageBanner from "@/components/PageBanner";
import RegisterForm from "./RegisterForm";

export const metadata = { title: "Join the club" };

export default function RegisterPage() {
  return (
    <>
      <PageBanner title="Join the club">Create a member account to RSVP to events and see your dashboard.</PageBanner>
      <Container as="section" size="form" className="pt-4 pb-20">
        <RegisterForm />
      </Container>
    </>
  );
}
