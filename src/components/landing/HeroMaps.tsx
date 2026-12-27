"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useState } from "react";
import { HERO_MAPS, type HeroMapSlug } from "@/lib/landing/hero";
import datacenterDark from "./hero-map-datacenter-dark.jpg";
import datacenterDarkPhone from "./hero-map-datacenter-dark-phone.jpg";
import datacenterLight from "./hero-map-datacenter-light.jpg";
import datacenterLightPhone from "./hero-map-datacenter-light-phone.jpg";
import defenceDark from "./hero-map-defenceproc-dark.jpg";
import defenceDarkPhone from "./hero-map-defenceproc-dark-phone.jpg";
import defenceLight from "./hero-map-defenceproc-light.jpg";
import defenceLightPhone from "./hero-map-defenceproc-light-phone.jpg";
import railwaysDark from "./hero-map-railways-dark.jpg";
import railwaysDarkPhone from "./hero-map-railways-dark-phone.jpg";
import railwaysLight from "./hero-map-railways-light.jpg";
import railwaysLightPhone from "./hero-map-railways-light-phone.jpg";

type Pair = { dark: StaticImageData; light: StaticImageData };
// `phone`: the upright picture taken from a narrow map, so the labels drawn into it are large on a phone.
// A map without one shows its 4:3 picture on phones too.
const PICTURES: Record<HeroMapSlug, Pair & { phone?: Pair }> = {
  datacenter: { dark: datacenterDark, light: datacenterLight, phone: { dark: datacenterDarkPhone, light: datacenterLightPhone } },
  defenceproc: { dark: defenceDark, light: defenceLight, phone: { dark: defenceDarkPhone, light: defenceLightPhone } },
  railways: { dark: railwaysDark, light: railwaysLight, phone: { dark: railwaysDarkPhone, light: railwaysLightPhone } },
};
const SIZES = "(min-width: 1536px) 700px, (min-width: 1024px) 48vw, 100vw";

// The hero's look at the product: a still picture of a live 3D map, switched by the tabs, that opens
// the map itself (the whole picture is the link). Pictures, not the 3D scene, so the page loads fast. They stay lazy: the browser
// then fetches only the one on show, not the other theme's.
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
      {/* The whole picture opens the 3D map; "Open overview" below goes to the industry's page.
          Phones get the upright picture, edge to edge; tablets and up the 4:3 one. */}
      <Link href={href} aria-label={`Open the ${map.label} 3D map`} className="block overflow-hidden bg-panel max-md:-mx-5 md:aspect-4/3 md:rounded-sm">
        {picture.phone && (
          <span className="block md:hidden">
            <Image key={`${map.slug}-dark-phone`} src={picture.phone.dark} alt="" sizes="100vw" fetchPriority="high" placeholder="blur" className="block h-auto w-full [[data-theme=light]_&]:hidden" />
            <Image key={`${map.slug}-light-phone`} src={picture.phone.light} alt="" sizes="100vw" fetchPriority="high" placeholder="blur" className="hidden h-auto w-full [[data-theme=light]_&]:block" />
          </span>
        )}
        <span className={picture.phone ? "hidden h-full md:block" : "block h-full max-md:aspect-4/3"}>
          <Image key={`${map.slug}-dark`} src={picture.dark} alt="" sizes={SIZES} fetchPriority="high" placeholder="blur" className="block h-full w-full object-cover [[data-theme=light]_&]:hidden" />
          <Image key={`${map.slug}-light`} src={picture.light} alt="" sizes={SIZES} fetchPriority="high" placeholder="blur" className="hidden h-full w-full object-cover [[data-theme=light]_&]:block" />
        </span>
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
