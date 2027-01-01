"use client";

// The loading screen between pages. When the next page takes longer than WAIT, the page fades into an empty sheet
// with one of Coby's sketches (LoadingSketch.js) until the new page is there. Quick page changes show nothing.
// Not a plan task; Coby asked for it on 2026-12-31. layout.js renders it once.
//
// This covers the wait for the page itself. Once a page is open, its own <LoadingState> covers the wait for its data,
// and carries on with the same sketch.
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import LoadingSketch from "@/components/LoadingSketch";
import { PAGE_CHANGE, WAIT } from "@/lib/loading/page-change";

const LEAST = 900; // once it shows, it stays this long (milliseconds), so it never just flashes
const MOST = 20000; // a way out, in case we never hear that the page arrived

// The sheet starts under the navbar, so people can still go somewhere else.
const navbarBottom = () => Math.max(0, document.querySelector("body > header")?.getBoundingClientRect().bottom ?? 0);

export default function PageLoading() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [sheet, setSheet] = useState("closed"); // "closed", "open" or "leaving"
  const [top, setTop] = useState(0);
  const timer = useRef(null); // the next thing that will happen: the sheet opens or leaves
  const openedAt = useRef(0);

  function later(action, milliseconds) {
    clearTimeout(timer.current);
    timer.current = setTimeout(action, milliseconds);
  }
  const leave = () => setSheet((now) => (now === "open" ? "leaving" : now));
  function open() {
    openedAt.current = performance.now();
    setTop(navbarBottom());
    setSheet("open");
    later(leave, MOST);
  }

  // The page is here: forget about opening the sheet, or take it away.
  const arrived = useEffectEvent(() => {
    clearTimeout(timer.current);
    if (sheet === "open") later(leave, Math.max(0, openedAt.current + LEAST - performance.now()));
  });

  const pageChanges = useEffectEvent(({ detail: next }) => {
    // Moves within a page (#links, a calendar month, a filter) don't need a loading screen.
    if (next === pathname) arrived();
    // Already open for an earlier click: it stays for the new page.
    else if (sheet === "open") later(leave, MOST);
    else later(open, WAIT * 1000);
  });

  useEffect(() => {
    // Fetched once the site is running, so the sketches are ready before the first slow page.
    import("@/lib/loading/sketches").catch(() => {});
    const onPageChange = (event) => pageChanges(event);
    window.addEventListener(PAGE_CHANGE, onPageChange);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener(PAGE_CHANGE, onPageChange);
    };
  }, []);

  useEffect(() => arrived(), [pathname, search]);

  useEffect(() => {
    if (sheet !== "open") return;
    const follow = () => setTop(navbarBottom());
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", follow);
    return () => {
      window.removeEventListener("scroll", follow);
      window.removeEventListener("resize", follow);
    };
  }, [sheet]);

  if (sheet === "closed") return null;
  return (
    <div
      className="loading-sheet fixed inset-x-0 bottom-0 z-30 bg-background"
      data-leaving={sheet === "leaving" ? "" : undefined}
      style={{ top }}
      onAnimationEnd={() => sheet === "leaving" && setSheet("closed")}
    >
      <LoadingSketch label="Loading the page…" wait={0} />
    </div>
  );
}
