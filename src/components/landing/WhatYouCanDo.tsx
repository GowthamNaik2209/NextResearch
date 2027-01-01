"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { whatRows, type WhatId } from "@/lib/landing/what";
import analysisDark from "./hero-map-defenceproc-dark.jpg";
import analysisDarkPhone from "./hero-map-defenceproc-dark-phone.jpg";
import analysisLight from "./hero-map-defenceproc-light.jpg";
import analysisLightPhone from "./hero-map-defenceproc-light-phone.jpg";
import basketsDark from "./what-baskets-dark.jpg";
import basketsDarkPhone from "./what-baskets-dark-phone.jpg";
import basketsLight from "./what-baskets-light.jpg";
import basketsLightPhone from "./what-baskets-light-phone.jpg";
import dailyDark from "./what-daily-dark.jpg";
import dailyDarkPhone from "./what-daily-dark-phone.jpg";
import dailyLight from "./what-daily-light.jpg";
import dailyLightPhone from "./what-daily-light-phone.jpg";
import iposDark from "./what-ipos-dark.jpg";
import iposDarkPhone from "./what-ipos-dark-phone.jpg";
import iposLight from "./what-ipos-light.jpg";
import iposLightPhone from "./what-ipos-light-phone.jpg";
import poolsDark from "./what-pools-dark.jpg";
import poolsDarkPhone from "./what-pools-dark-phone.jpg";
import poolsLight from "./what-pools-light.jpg";
import poolsLightPhone from "./what-pools-light-phone.jpg";
import protablesDark from "./what-protables-dark.jpg";
import protablesDarkPhone from "./what-protables-dark-phone.jpg";
import protablesLight from "./what-protables-light.jpg";
import protablesLightPhone from "./what-protables-light-phone.jpg";
import testerDark from "./what-tester-dark.jpg";
import testerDarkPhone from "./what-tester-dark-phone.jpg";
import testerLight from "./what-tester-light.jpg";
import testerLightPhone from "./what-tester-light-phone.jpg";

type Pictures = { dark: StaticImageData; light: StaticImageData; darkPhone: StaticImageData; lightPhone: StaticImageData };
const PICTURES: Record<WhatId, Pictures> = {
  analysis: { dark: analysisDark, light: analysisLight, darkPhone: analysisDarkPhone, lightPhone: analysisLightPhone },
  pools: { dark: poolsDark, light: poolsLight, darkPhone: poolsDarkPhone, lightPhone: poolsLightPhone },
  protables: { dark: protablesDark, light: protablesLight, darkPhone: protablesDarkPhone, lightPhone: protablesLightPhone },
  tester: { dark: testerDark, light: testerLight, darkPhone: testerDarkPhone, lightPhone: testerLightPhone },
  baskets: { dark: basketsDark, light: basketsLight, darkPhone: basketsDarkPhone, lightPhone: basketsLightPhone },
  ipos: { dark: iposDark, light: iposLight, darkPhone: iposDarkPhone, lightPhone: iposLightPhone },
  daily: { dark: dailyDark, light: dailyLight, darkPhone: dailyDarkPhone, lightPhone: dailyLightPhone },
};
const STEP_MS = 7000;
const SIZES = "(min-width: 1536px) 760px, (min-width: 1024px) 52vw, (min-width: 768px) 50vw, 100vw";

/**
 * What the site does, at a glance: a numbered list, the lit row's page pictured beside it with a link to
 * open it (a row of tabs over the picture on phones). It moves on by itself until someone touches it, and
 * never for people who asked their device for less motion. The account menu, the "/" shortcut and the
 * assistant's guide link to /#how, so the id stays.
 */
export function WhatYouCanDo({ daily }: { daily: boolean }) {
  const rows = whatRows(daily);
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const row = rows[at];
  const picture = PICTURES[row.id];

  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let inView = false;
    const seen = new IntersectionObserver(([e]) => (inView = e.isIntersecting), { threshold: 0.4 });
    if (root.current) seen.observe(root.current);
    const next = () => {
      const el = root.current;
      // Not while it is off screen, in a hidden tab, or under the reader's pointer or keyboard.
      if (!el || !inView || document.hidden || el.matches(":hover") || el.contains(document.activeElement)) return;
      setAt((i) => (i + 1) % rows.length);
    };
    // The first picture gets its full time: on a tall phone it is on the first screen, under the opening (Opening.tsx).
    const page = document.documentElement;
    let timer: number | undefined;
    const start = () => {
      window.clearInterval(timer);
      if (!page.hasAttribute("data-opening")) timer = window.setInterval(next, STEP_MS);
    };
    const opening = new MutationObserver(start);
    opening.observe(page, { attributes: true, attributeFilter: ["data-opening"] });
    start();
    return () => {
      window.clearInterval(timer);
      opening.disconnect();
      seen.disconnect();
    };
  }, [auto, rows.length]);

  // Phones: the tabs are a sideways-scrolling row, so bring the lit one into it. Only the row moves, never the page.
  useEffect(() => {
    const ol = list.current;
    const tab = ol?.children[at] as HTMLElement | undefined;
    if (!ol || !tab || ol.scrollWidth <= ol.clientWidth) return;
    const left = ol.scrollLeft + tab.getBoundingClientRect().left - ol.getBoundingClientRect().left - 20;
    ol.scrollTo({ left, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [at]);

  return (
    <section ref={root} id="how" aria-labelledby="how-h" onPointerDown={() => setAuto(false)} className="scroll-mt-20">
      <div className="mx-auto flex max-w-page flex-col gap-5 px-5 pt-12 pb-12 sm:pt-[3.75rem] sm:pb-[3.75rem] md:gap-8">
        <h2 id="how-h" className="sr font-display text-[1.75rem] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[2.375rem]">
          What you can do here
        </h2>
        <div className="grid grid-cols-1 gap-x-10 gap-y-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-14">
          <ol ref={list} className="scrollbar-none -mx-5 flex gap-6 overflow-x-auto px-5 max-md:border-b max-md:border-line md:mx-0 md:flex-col md:gap-0 md:overflow-visible md:border-t md:border-ink md:px-0">
            {rows.map((r, i) => (
              <li key={r.id} className="flex-none md:border-b md:border-line">
                {/* relative: holds the phone's hidden line inside the scrolling row, or the page scrolls sideways. */}
                <button
                  type="button"
                  aria-pressed={i === at}
                  onClick={() => {
                    setAuto(false);
                    setAt(i);
                  }}
                  className={
                    "relative min-h-11 cursor-pointer text-left text-ink max-md:border-b-2 max-md:text-[15px] md:grid md:w-full md:grid-cols-[2.75rem_minmax(0,1fr)] md:items-baseline md:py-3.5 " +
                    (i === at ? "font-semibold max-md:border-gold md:shadow-[inset_0_-2px_0_var(--gold)]" : "max-md:border-transparent hover:text-accent")
                  }
                >
                  <span aria-hidden className="num text-sm text-ink-soft max-md:hidden">
                    0{i + 1}
                  </span>
                  <span className="md:font-display md:text-[1.375rem] md:leading-tight md:font-semibold">{r.name}</span>
                  <span className="text-[15px] font-normal text-ink-soft max-md:sr-only md:col-start-2">{r.line}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="flex min-w-0 flex-col self-start border border-t-ink border-line">
            {/* One shape for every picture, so the page under it never moves. Not a second stop for the keyboard: the link below opens the same page. */}
            <Link href={row.href} tabIndex={-1} className="relative block aspect-[390/400] overflow-hidden bg-bg md:aspect-[960/700]">
              <span className="block h-full md:hidden">
                <Image key={`${row.id}-dark-phone`} src={picture.darkPhone} alt={row.alt} sizes="100vw" placeholder="blur" className="block h-full w-full object-cover object-top [[data-theme=light]_&]:hidden" />
                <Image key={`${row.id}-light-phone`} src={picture.lightPhone} alt={row.alt} sizes="100vw" placeholder="blur" className="hidden h-full w-full object-cover object-top [[data-theme=light]_&]:block" />
              </span>
              <span className="hidden h-full md:block">
                <Image key={`${row.id}-dark`} src={picture.dark} alt={row.alt} sizes={SIZES} placeholder="blur" className="block h-full w-full object-cover object-top [[data-theme=light]_&]:hidden" />
                <Image key={`${row.id}-light`} src={picture.light} alt={row.alt} sizes={SIZES} placeholder="blur" className="hidden h-full w-full object-cover object-top [[data-theme=light]_&]:block" />
              </span>
            </Link>
            <p className="flex items-baseline justify-between gap-4 border-t border-line px-4 py-3 text-[15px]">
              <span className="text-ink-soft">{row.line}</span>
              <Link href={row.href} className="tap-y flex-none font-semibold text-ink underline underline-offset-4 hover:text-accent">
                Open {row.id === "daily" ? "the Daily" : row.name}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
