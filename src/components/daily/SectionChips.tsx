"use client";

import { useEffect, useRef, useState } from "react";

// Fades the last 32px to transparent (a mask, so it follows the page background in both themes).
const FADE = "linear-gradient(to right, #000 calc(100% - 32px), transparent)";

/**
 * "In this edition": one text link per section on the page, underlined while its section is on screen. It
 * is the only row on the page that scrolls sideways, and it sticks under the site header at every width.
 */
export function SectionChips({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  // The row sticks right under the site header, whose height changes with the width.
  const [top, setTop] = useState(57);
  const row = useRef<HTMLElement>(null);
  // More links to the right than fit: the row's right edge fades out as a hint that it scrolls.
  const [more, setMore] = useState(false);
  // The link last pressed: sections that sit side by side come on screen together, so the one the reader
  // asked for is the one underlined.
  const picked = useRef("");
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
        const hits = entries.filter((e) => e.isIntersecting).sort((x, y) => x.boundingClientRect.top - y.boundingClientRect.top);
        const hit = hits[0];
        if (!hit) return;
        const mine = hits.find((e) => e.target.id === picked.current && Math.abs(e.boundingClientRect.top - hit.boundingClientRect.top) <= 4);
        setActive((mine ?? hit).target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    // Back at the very top no section is in the band above, so the row returns to its first link, as on load.
    const atTop = () => {
      if (window.scrollY < 8 && items[0]) setActive(items[0].id);
    };
    window.addEventListener("scroll", atTop, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", atTop);
    };
  }, [items]);

  // Keep the underlined link in view inside the row (never scrolls the page itself).
  useEffect(() => {
    const r = row.current;
    const link = r?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!r || !link) return;
    const left = link.offsetLeft - r.offsetLeft;
    if (left < r.scrollLeft || left + link.offsetWidth > r.scrollLeft + r.clientWidth) r.scrollTo({ left: Math.max(0, left - 16), behavior: "smooth" });
  }, [active]);

  return (
    <nav
      ref={row}
      aria-label="In this edition"
      onScroll={readMore}
      style={more ? { top, maskImage: FADE, WebkitMaskImage: FADE } : { top }}
      className="scrollbar-none sticky z-30 -mx-4 flex gap-x-6 overflow-x-auto border-b border-line bg-bg px-4 pt-1 sm:-mx-5 sm:px-5"
    >
      {items.map((i) => (
        <a
          key={i.id}
          href={`#${i.id}`}
          data-id={i.id}
          data-on={active === i.id}
          aria-current={active === i.id ? "location" : undefined}
          onClick={() => {
            picked.current = i.id;
            setActive(i.id);
          }}
          className="tab min-h-11 flex-none"
        >
          {i.label}
        </a>
      ))}
    </nav>
  );
}
