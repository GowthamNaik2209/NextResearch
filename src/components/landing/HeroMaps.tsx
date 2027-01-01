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
// the map itself (the whole picture is the link). Not shown on phones (Hero.tsx). Pictures, not the 3D
// scene, so the page loads fast. They stay lazy: the browser then fetches only the one on show, not the
// other theme's, and none on a phone.
export function HeroMaps() {
  const [picked, setPicked] = useState(0);
  const map = HERO_MAPS[picked];
  const href = `/sector/${map.slug}/explore`;
  const picture = PICTURES[map.slug];
  return (
    <figure className="flex w-full min-w-0 flex-col gap-3.5">
      <div role="group" aria-label="Choose a map" className="flex flex-wrap gap-x-6 gap-y-1 text-[15px]">
        {HERO_MAPS.map((m, i) => (
          <button key={m.slug} type="button" aria-pressed={i === picked} onClick={() => setPicked(i)} className="tab min-h-11 cursor-pointer">
            {m.label}
          </button>
        ))}
      </div>
      {/* The whole picture opens the 3D map; "Open overview" below goes to the industry's page. */}
      <Link href={href} aria-label={`Open the ${map.label} 3D map`} className="block aspect-4/3 overflow-hidden rounded-sm bg-panel">
        <Image key={`${map.slug}-dark`} src={picture.dark} alt="" sizes={SIZES} fetchPriority="high" placeholder="blur" className="block h-full w-full object-cover [[data-theme=light]_&]:hidden" />
        <Image key={`${map.slug}-light`} src={picture.light} alt="" sizes={SIZES} fetchPriority="high" placeholder="blur" className="hidden h-full w-full object-cover [[data-theme=light]_&]:block" />
      </Link>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1.5 text-[15px]">
        <p aria-live="polite" className="min-w-0 flex-[1_1_17.5rem] text-ink">
          <span className="font-semibold text-accent">{map.lead}</span> {map.line}
        </p>
        <Link href={`/sector/${map.slug}`} className="tap-y font-semibold text-ink underline underline-offset-4 hover:text-accent">
          Open overview
        </Link>
      </figcaption>
    </figure>
  );
}
