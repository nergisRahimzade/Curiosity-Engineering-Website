// W5D3-FE: The "← Officer home" link above a page's title. Every page that sits
// under another page uses it, so the way back always looks the same.
//
//   <BackLink href="/officer">Officer home</BackLink>
import Button from "@/components/Button";

export default function BackLink({ href, children }) {
  return (
    // The negative margin lines the arrow up with the title below.
    <Button href={href} variant="ghost" size="sm" className="-ml-3">
      <span aria-hidden="true">←</span> {children}
    </Button>
  );
}
