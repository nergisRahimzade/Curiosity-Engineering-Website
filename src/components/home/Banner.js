// Home's banner: the drawn title, one sentence and the club's socials, in the middle of the page, over faint map
// lines. The dashed line closes the header, and is the only divider on the page above the footer.
import Container from "@/components/Container";
import BannerTitle from "@/components/home/BannerTitle";
import SocialLinks from "@/components/home/SocialLinks";

export default function Banner({ children }) {
  return (
    <section className="page-banner relative pt-14 pb-17 text-center">
      <div aria-hidden="true" className="map-lines absolute inset-0" />
      <Container className="relative">
        <BannerTitle />
        <p className="mx-auto mt-7 max-w-[30rem] text-[1.1875rem] leading-relaxed font-light text-balance text-heading">
          {children}
        </p>
        <SocialLinks />
      </Container>
      <div aria-hidden="true" className="dashed-line absolute inset-x-0 bottom-0 h-2.5" />
    </section>
  );
}
