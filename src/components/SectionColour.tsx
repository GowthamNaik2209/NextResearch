"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { sectionHue } from "@/lib/section-colour";

// Marks the page with its section's colour (globals.css, "Section colours", reads it with :has()). In the
// layout rather than on each page: the server renders it into the cached HTML, and it follows links
// between sections without a reload. Pages outside the sections have no hue and keep the brand colour.
//
// The span is always there and its attribute may differ: an unknown address under a section (/baskets/a/b)
// is served the one cached 404 page, whose HTML can't know the address. A missing span would fail
// hydration and re-render the whole page, dropping a light-theme reader to dark. React leaves a
// suppressed attribute as the server sent it, so the effect sets it.
export function SectionColour() {
  const hue = sectionHue(usePathname());
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (hue) ref.current?.setAttribute("data-page-hue", hue);
    else ref.current?.removeAttribute("data-page-hue");
  }, [hue]);
  return <span ref={ref} hidden suppressHydrationWarning data-page-hue={hue ?? undefined} />;
}
