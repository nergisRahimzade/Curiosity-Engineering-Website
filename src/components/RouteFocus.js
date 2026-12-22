// W6D1-FE: After you follow a link inside a page, that link is gone, and the next
// Tab used to land in the footer, skipping the whole new page. This moves focus to
// the new page's <main> instead. Links in the navbar and footer stay on screen, so
// they keep focus. It draws nothing; layout.js renders it once.
"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { focusMainIfLost } from "@/lib/focus";

export default function RouteFocus() {
  const pathname = usePathname();
  const lastPathname = useRef(pathname);
  useEffect(() => {
    // Not on the first load: the browser starts at the top by itself.
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    focusMainIfLost();
  }, [pathname]);
  return null;
}
