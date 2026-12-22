// W5D3-FE: A link to a form further down the same page (href ends in "#editor").
// On phones the form sits below the whole list. Next only scrolls when the
// address changes, so tapping the same record twice did nothing the second
// time. This scrolls there again.
//
// W5D5-FE: it also moves keyboard focus to the form's heading. Next only
// scrolls, so the next Tab used to land back in the list, and screen readers
// heard nothing. The form needs a <JumpTarget> with the same id around it.
//
//   <JumpLink href="/officer/projects?edit=5#editor">Robot</JumpLink>
//   <JumpLink button href="/officer/projects#editor">Add project</JumpLink>
//   <JumpTarget id="editor"><ProjectForm /></JumpTarget>
"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import Button from "@/components/Button";
import { isShown } from "@/lib/focus";

// The form waiting for focus while Next fetches its new content: { id, address }.
let waitingFor = null;

// "/officer/projects" + "edit=5", written the same way for every caller.
const addressOf = (pathname, search) => `${pathname}?${new URLSearchParams(search)}`;

// Call this with the same address just before router.replace("…#editor") or
// anything else that swaps the form, so focus isn't lost along with the old
// form's buttons. The address matters: every form is called "editor", so
// someone who leaves before the form loads would otherwise be pulled into the
// form on the next page they open.
export function focusFormAfterChange(href) {
  const next = new URL(href, window.location.href);
  waitingFor = { id: next.hash.slice(1), address: addressOf(next.pathname, next.search) };
}

// Focus goes to the heading, so a screen reader says "Edit project".
function focusForm(target) {
  const heading = target.querySelector("h2") ?? target;
  heading.tabIndex = -1; // lets code focus it, without adding a Tab stop
  heading.focus({ preventScroll: true });
}

function jump(href) {
  const next = new URL(href, window.location.href);
  const id = next.hash.slice(1);
  const { pathname, search } = window.location;
  if (next.pathname !== pathname || next.search !== search) {
    // The form is about to change. JumpTarget focuses the new one.
    focusFormAfterChange(href);
    return;
  }
  // The right form is already here.
  // Next keeps earlier pages in the document, hidden, and they can use the same id.
  const form = [...document.querySelectorAll(`[id="${id}"]`)].find(isShown);
  if (!form) return;
  if (next.href === window.location.href) form.scrollIntoView(); // else Next scrolls
  focusForm(form);
}

export default function JumpLink({ href, button = false, ...props }) {
  const Tag = button ? Button : Link;
  // onNavigate, not onClick: it skips Ctrl/Cmd+click, which opens a new tab.
  return <Tag href={href} onNavigate={() => jump(href)} {...props} />;
}

export function JumpTarget({ id, children }) {
  const ref = useRef(null);
  // "?edit=5" changes together with the form it opens, so this is the moment
  // the new form is on screen.
  const address = addressOf(usePathname(), useSearchParams());
  useEffect(() => {
    if (waitingFor?.id !== id || waitingFor.address !== address) return;
    waitingFor = null;
    focusForm(ref.current);
  }, [id, address]);
  return <div ref={ref} id={id} className="min-w-0 scroll-mt-8">{children}</div>;
}
