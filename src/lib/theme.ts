"use client";

import { useSyncExternalStore } from "react";

// One reader for the site's light/dark theme (data-theme on <html>, set before paint by the inline
// script in layout.tsx and flipped by ThemeToggle). Charts and the 3D engine need it in JS because
// their colours are drawn, not styled.

export type SiteTheme = "light" | "dark";

export const readTheme = (): SiteTheme =>
  document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";

/**
 * A CSS custom property's current value on <html>, or the fallback when it is unset. A section's line and
 * panel colours are blends (color-mix in globals.css), which the chart library can't read, so those come
 * back as the plain hex the browser paints.
 */
export const cssVar = (name: string, fallback = "") => {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v.startsWith("color-mix(") ? paintedHex(v) || fallback : v || fallback;
};

const painted = new Map<string, string>();
function paintedHex(colour: string): string {
  const known = painted.get(colour);
  if (known) return known;
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, 1, 1);
  const hex = "#" + [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((n) => n.toString(16).padStart(2, "0")).join("");
  painted.set(colour, hex);
  return hex;
}

function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

/** The current theme, following the toggle live. The server render assumes dark, the default. */
export function useSiteTheme(): SiteTheme {
  return useSyncExternalStore(subscribe, readTheme, () => "dark");
}
