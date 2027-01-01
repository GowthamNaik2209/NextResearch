// The landing page's "What you can do here": one row per part of the site, industries first, with the
// picture shown beside it (src/components/landing/what-<id>-<theme>.jpg, and -phone; Analysis uses the
// hero's defence map). scripts/landing-pictures.mjs retakes them.
export type WhatId = "analysis" | "pools" | "protables" | "tester" | "baskets" | "ipos" | "daily";
export type WhatRow = { id: WhatId; name: string; line: string; href: string; alt: string };

const ROWS: WhatRow[] = [
  { id: "analysis", name: "Analysis", line: "Every industry and policy, step by step", href: "/docs", alt: "The 3D map of defence procurement, each part labelled" },
  { id: "pools", name: "Industry pools", line: "Which part of an industry holds the money", href: "/industry-pools", alt: "Defence procurement's revenue split across its steps and the companies in each" },
  { id: "protables", name: "Pro tables", line: "Compare companies on any figure", href: "/pro-tables", alt: "Defence companies in a table with market cap, P/E, ROCE and growth" },
  { id: "tester", name: "Strategy tester", line: "Try entry and exit rules on past prices", href: "/signals", alt: "A stock's price chart with each entry and exit marked" },
  { id: "baskets", name: "Baskets", line: "Group stocks and see how they did", href: "/baskets", alt: "A basket of defence stocks charted against the Nifty 50" },
  { id: "ipos", name: "IPOs", line: "The offer document, read for you", href: "/ipos", alt: "Upcoming IPOs with what each company does and its issue size" },
  { id: "daily", name: "Daily", line: "The market day on one page", href: "/daily", alt: "The front page of NextResearch Daily" },
];

/** The rows to show: the Daily's only while it is on (DAILY_ENABLED). */
export const whatRows = (daily: boolean): WhatRow[] => (daily ? ROWS : ROWS.filter((r) => r.id !== "daily"));
