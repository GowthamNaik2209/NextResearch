"use client";

import { useLayoutEffect } from "react";
import { setTheme } from "./ThemeToggle";

// The reader's saved theme, applied again when a page is drawn wholly in the browser. A missing industry or
// company (notFound() in a dynamic route) is sent as an empty shell and React builds the page, root layout
// included, on the client: the layout's inline theme script does not run there, and <html> is written with
// the light default. This runs before the first paint, so a saved dark theme stays dark with no flash.
export function SavedTheme() {
  useLayoutEffect(() => {
    try {
      const saved = localStorage.getItem("nr-theme");
      if (saved === "dark" || saved === "light") setTheme(saved);
    } catch {}
  }, []);
  return null;
}
