"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useState } from "react";
import { HERO_MAPS, type HeroMapSlug } from "@/lib/landing/hero";
import datacenterDark from "./hero-map-datacenter-dark.jpg";
import datacenterLight from "./hero-map-datacenter-light.jpg";
import defenceDark from "./hero-map-defenceproc-dark.jpg";
import defenceLight from "./hero-map-defenceproc-light.jpg";
import railwaysDark from "./hero-map-railways-dark.jpg";
import railwaysLight from "./hero-map-railways-light.jpg";

const PICTURES: Record<HeroMapSlug, { dark: StaticImageData; light: StaticImageData }> = {
  datacenter: { dark: datacenterDark, light: datacenterLight },
  defenceproc: { dark: defenceDark, light: defenceLight },
  railways: { dark: railwaysDark, light: railwaysLight },
};
const SIZES = "(min-width: 1536px) 700px, (min-width: 1024px) 48vw, 100vw";

// The hero's look at the product: a still picture of a live 3D map, switched by the tabs, that opens
// the map itself. Pictures, not the 3D scene, so the page loads fast. They stay lazy: the browser
// then fetches only the one on show, not the other theme's (or any on phones, where this is hidden).
export function HeroMaps() {
  const [picked, setPicked] = useState(0);
  const map = HERO_MAPS[picked];
  const href = `/sector/${map.slug}/explore`;
  const picture = PICTURES[map.slug];
  return (
    <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-line bg-panel shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div role="group" aria-label="Choose a map" className="inline-flex rounded-full border border-btn bg-bg/60 p-1">
          {HERO_MAPS.map((m, i) => (
            <button
              key={m.slug}
              type="button"
              aria-pressed={i === picked}
              onClick={() => setPicked(i)}
              className={"tap-target cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors xl:px-4 " + (i === picked ? "bg-accent text-bg" : "text-ink-soft hover:text-ink")}
            >
              {m.label}
            </button>
          ))}
        </div>
        <Link href={`${href}?maps=1`} className="tap-target text-sm font-semibold text-ink underline decoration-accent underline-offset-4 hover:text-accent">
          All maps
        </Link>
      </div>
      {/* The picture opens the map too; "Open this map" below is the link for keyboards and readers. */}
      <Link href={href} tabIndex={-1} aria-hidden className="block aspect-4/3 bg-bg">
        <Image key={`${map.slug}-dark`} src={picture.dark} alt="" sizes={SIZES} fetchPriority="high" placeholder="blur" className="block h-full w-full object-cover [[data-theme=light]_&]:hidden" />
        <Image key={`${map.slug}-light`} src={picture.light} alt="" sizes={SIZES} fetchPriority="high" placeholder="blur" className="hidden h-full w-full object-cover [[data-theme=light]_&]:block" />
      </Link>
      <div className="flex items-center justify-between gap-4 border-t border-line px-4 py-3">
        <p aria-live="polite" className="min-w-0 text-[13px] leading-snug text-ink-soft">
          {map.line}
        </p>
        <Link href={href} className="flex-none rounded-lg border border-btn px-4 py-2 text-sm font-semibold text-ink hover:bg-accent/10">
          Open this map
        </Link>
      </div>
    </div>
  );
}
