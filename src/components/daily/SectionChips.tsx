"use client";

import { useEffect, useRef, useState } from "react";

// Fades the last 32px to transparent (a mask, so it follows the page background in both themes).
const FADE = "linear-gradient(to right, #000 calc(100% - 32px), transparent)";

/**
 * "In this edition": one chip per section on the page, lit while its section is on screen. It is the
 * only row on the page that scrolls sideways; below 1024px it sticks under the site header.
 */
export function SectionChips({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  // Below 1024px the row sticks right under the site header, whose height changes with the width.
  const [top, setTop] = useState(57);
  const row = useRef<HTMLElement>(null);
  // More chips to the right than fit: the row's right edge fades out as a hint that it scrolls.
  const [more, setMore] = useState(false);
  const readMore = () => {
    const r = row.current;
    if (r) setMore(r.scrollLeft + r.clientWidth < r.scrollWidth - 4);
  };

  useEffect(() => {
    const r = row.current;
    if (!r) return;
    readMore();
    const ro = new ResizeObserver(readMore);
    ro.observe(r);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    const read = () => setTop(Math.floor(header.getBoundingClientRect().height));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const els = items.flatMap((i) => document.getElementById(i.id) ?? []);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);

  // Keep the lit chip in view inside the row (never scrolls the page itself).
  useEffect(() => {
    const r = row.current;
    const chip = r?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!r || !chip) return;
    const left = chip.offsetLeft - r.offsetLeft;
    if (left < r.scrollLeft || left + chip.offsetWidth > r.scrollLeft + r.clientWidth) r.scrollTo({ left: Math.max(0, left - 16), behavior: "smooth" });
  }, [active]);

  return (
    <nav
      ref={row}
      aria-label="In this edition"
      onScroll={readMore}
      style={more ? { top, maskImage: FADE, WebkitMaskImage: FADE } : { top }}
      className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto border-b border-line bg-bg px-4 py-3 sm:-mx-5 sm:px-5 max-lg:sticky max-lg:z-30 lg:mx-0 lg:border-b-0 lg:px-0"
    >
      {items.map((i) => (
        <a
          key={i.id}
          href={`#${i.id}`}
          data-id={i.id}
          aria-current={active === i.id ? "location" : undefined}
          className={`inline-flex min-h-10 flex-none items-center whitespace-nowrap rounded-full border border-accent px-3.5 text-label font-medium ${
            active === i.id ? "bg-accent text-bg" : "text-ink hover:bg-panel-2"
          }`}
        >
          {i.label}
        </a>
      ))}
    </nav>
  );
}
