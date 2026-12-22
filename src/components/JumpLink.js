// W5D3-FE: A link to a form further down the same page (href ends in "#editor").
// On phones the form sits below the whole list. Next only scrolls when the
// address changes, so tapping the same record twice did nothing the second
// time. This scrolls there again.
//
//   <JumpLink href="/officer/projects?edit=5#editor">Robot</JumpLink>
//   <JumpLink button href="/officer/projects#editor">Add project</JumpLink>
"use client";

import Link from "next/link";
import Button from "@/components/Button";

function jumpAgain(href) {
  const target = new URL(href, window.location.href);
  if (target.href !== window.location.href) return; // a new address: Next scrolls
  // Next keeps earlier pages in the document, hidden, and they can use the same id.
  const forms = document.querySelectorAll(`[id="${target.hash.slice(1)}"]`);
  [...forms].find((form) => form.checkVisibility())?.scrollIntoView();
}

export default function JumpLink({ href, button = false, ...props }) {
  const Tag = button ? Button : Link;
  // onNavigate, not onClick: it skips Ctrl/Cmd+click, which opens a new tab.
  return <Tag href={href} onNavigate={() => jumpAgain(href)} {...props} />;
}
