import Container from "@/components/Container";
import FooterLinks from "@/components/FooterLinks";
import { site } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <Container className="flex flex-col gap-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>{site.name}</p>
        <nav aria-label="Footer">
          <FooterLinks />
        </nav>
      </Container>
    </footer>
  );
}
