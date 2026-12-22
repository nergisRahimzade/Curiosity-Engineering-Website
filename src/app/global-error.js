"use client";
// W5D4-FE: The last safety net, shown only when the root layout itself fails
// (for example the navbar). It replaces the whole page, so it needs its own
// <html>, <body> and styles, and it has no navbar or footer.
import ErrorState from "@/components/ErrorState";
import "./globals.css";

export default function GlobalError({ error, retry }) {
  return (
    <html lang="en">
      <body>
        <main>
          <ErrorState error={error} retry={retry} title="The site couldn't load" />
        </main>
      </body>
    </html>
  );
}
