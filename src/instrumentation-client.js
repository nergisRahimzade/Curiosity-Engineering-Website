// Next.js loads this file by its name, in the browser, before the page starts. It reports when someone goes to
// another page (a link, the Back button or our own code), for the loading sketches. Not a plan task; Coby asked
// for them on 2026-12-31. Guide: node_modules/next/dist/docs, "instrumentation-client".
import { announcePageChange } from "@/lib/loading/page-change";

export function onRouterTransitionStart(url) {
  announcePageChange(url);
}
