"use client";

// Frontend 7: one officer in Home's list. The bio pops up next to the photo and can cover the next officer's name,
// so Esc hides it, for mouse and keyboard users alike. It shows again the next time you point at or reach the photo.
// Only the pop-up hides: phones always show the bio (the `officer-bio` rules in globals.css).
//
// Kept apart from OfficerList.js, so that one can stay a server component and read the officers from the database.
import { useEffect, useState } from "react";

export default function OfficerItem({ className = "", children }) {
  const [bioHidden, setBioHidden] = useState(false);
  const show = () => setBioHidden(false);

  // On the window, because someone using a mouse has no focus inside the list.
  useEffect(() => {
    const hideOnEsc = (event) => {
      if (event.key === "Escape") setBioHidden(true);
    };
    window.addEventListener("keydown", hideOnEsc);
    return () => window.removeEventListener("keydown", hideOnEsc);
  }, []);

  return (
    <li
      className={`officer ${className}`}
      data-bio-hidden={bioHidden || undefined}
      onMouseEnter={show}
      onFocus={show}
    >
      {children}
    </li>
  );
}
