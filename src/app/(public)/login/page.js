// Login page (/login). Added in setup/frontend-plan-alignment so the route existed.
// W2D3-FE: Login page with loading, error and success states. The page is a
// server component so it can set the tab title; the form lives in LoginForm.js.
import Container from "@/components/Container";
import PageBanner from "@/components/PageBanner";
import LoginForm from "./LoginForm";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <>
      <PageBanner title="Log in">Members and officers log in here to see their dashboard.</PageBanner>
      <Container as="section" size="form" className="pt-4 pb-20">
        <LoginForm />
      </Container>
    </>
  );
}
