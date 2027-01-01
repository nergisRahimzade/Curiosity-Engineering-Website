import { Suspense } from "react";
import { Big_Shoulders, Geist } from "next/font/google";
import DrawnEdges from "@/components/DrawnEdges";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageLoading from "@/components/PageLoading";
import RouteFocus from "@/components/RouteFocus";
import { site } from "@/lib/site";
import { applySavedTheme } from "@/lib/theme";
import "./globals.css";

// The text font, per the minimal design rule.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// The drawn title's letters, for the navbar links only (Coby, 2026-12-23).
const bigShoulders = Big_Shoulders({
  variable: "--font-big-shoulders",
  subsets: ["latin"],
  weight: "700",
});

export const metadata = {
  title: {
    default: site.name,
    template: `%s · ${site.name}`,
  },
  description: site.description,
};

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning: the script below may add data-theme before React starts.
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${bigShoulders.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: applySavedTheme }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        {/* First thing a keyboard user reaches: jumps past the navbar
            (architecture doc, "Skip link"). Hidden until it gets focus. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:outline-2 focus:outline-accent"
        >
          Skip to content
        </a>
        <DrawnEdges />
        <Navbar />
        {/* tabIndex -1 lets the skip link move focus here in every browser. */}
        <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
          {children}
        </main>
        <Footer />
        {/* Suspense: these read the current path, like the navbar's links. */}
        <Suspense fallback={null}>
          <RouteFocus />
          <PageLoading />
        </Suspense>
      </body>
    </html>
  );
}
