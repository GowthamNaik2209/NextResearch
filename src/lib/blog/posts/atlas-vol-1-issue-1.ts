import type { BlogPost } from "../types";

// India Build-Out Atlas, Vol 1, Issue 1. Written from media/atlas/content.mjs; every figure is as
// printed in media/out/atlas/atlas-vol1-issue1.html ("figures as of 2 Dec 2026" on the cover).
export const atlasVol1Issue1: BlogPost = {
  slug: "atlas-vol-1-issue-1",
  title: "Power transmission, data centres and FMCG",
  date: "2026-12-03",
  tags: ["Atlas"],
  kicker: "Atlas · Vol 1, Issue 1",
  summary:
    "The first issue of the India Build-Out Atlas: how to read it, then power transmission, data centres and FMCG, step by step from raw material to customer, and where the money sits.",
  cover: { src: "/blog/atlas-vol-1-issue-1/cover.webp", alt: "Cover of the India Build-Out Atlas, Volume 1, Issue 1" },
  figuresAsOf: "2026-12-02",
  sections: [
    {
      heading: "How to read the Atlas",
      paragraphs: [
        "A ₹20 cup of chai at a roadside stall looks like one business. It is really several: a tea estate, a dairy and a sugar mill each sell something to the stall, and each keeps a little profit along the way. The Atlas draws the same picture for every industry, using the real results of listed companies.",
        "Each industry is split into steps, from raw material to the customer. For every step you see its share of the covered companies' sales and profit, and its profit per ₹100: how many rupees of profit it keeps from every ₹100 of sales. In the chai example (made-up numbers), the stall makes the most money in total, but the tea estate keeps the most of every ₹100 it sells, ₹33 against the stall's ₹17.",
        "A pricing-power rating (high, medium or low) shows how easily a step can raise prices. Big sales and big profit are not the same thing, and the tables are built to show the difference.",
      ],
    },
    {
      heading: "Power transmission & grid",
      paragraphs: [
        "Power made at a solar park hundreds of kilometres away reaches your switchboard over towers and cables, through giant transformers, over lines owned by a grid company and through a meter. Each of those steps is a business, and India now has to build far more of all of them.",
        "Solar and wind parks sit far from cities and peak demand keeps rising, so India plans ₹9.15 lakh crore of grid spending to 2032, centre and states together. New lines picked up to 6,108 circuit km in April–September 2026, from 2,411 a year earlier.",
        "Across the 40 covered companies, lenders and the power exchange earn 46% of the profit, and grid owners keep ₹17 of every ₹100 of sales. Equipment makers have strong pricing power today, because transformers are scarce worldwide.",
      ],
      link: { href: "/sector/transmission", label: "Explore power transmission & grid" },
    },
    {
      heading: "Data centres & AI infrastructure",
      paragraphs: [
        "Every UPI payment and every question you ask an AI app runs on a server in a data centre, a building that must never lose power or overheat. Before the first server switches on, the owner buys transformers, diesel gensets, battery backup, chillers and kilometres of cable, and listed Indian companies sell each of them.",
        "India ran about 1.6–1.75 GW of data-centre capacity in mid-2026, and JLL expects about 6 GW by 2029. Google, Microsoft and Amazon have pledged $65 bn+ for India cloud and AI to 2030.",
        "Servers bring in 35% of the sales of the 20 covered companies but keep ₹1 of every ₹100, because most of that step is distribution and the chips are imported. The makers of transformers, gensets and batteries keep ₹9–11.",
      ],
      link: { href: "/sector/datacenter", label: "Explore data centres & AI infrastructure" },
    },
    {
      heading: "FMCG",
      paragraphs: [
        "Toothpaste, tea, milk, a bar of soap: each pack passes through a farm or a mill, an ingredient maker, a packaging firm, the brand, and a distributor, shop or app before it reaches you. The brand on the pack is only one of the businesses that earns from it.",
        "Everyday packs are selling more again. All seven brands shown in the issue sold more packs in July–September 2026 than a year earlier, helped by 5% GST on most packaged goods since September 2025, and about 21% of FMCG sales in the top 8 metros now happen online.",
        "Farm and commodity firms bring in 43% of the sales of the 56 covered companies but 14% of the profit. The brands keep most of the rest, because they can raise prices or shrink packs without losing buyers.",
      ],
      link: { href: "/sector/fmcg", label: "Explore FMCG" },
    },
  ],
  previews: [
    { src: "/blog/atlas-vol-1-issue-1/page-2.webp", alt: "Atlas Issue 1, page 2: how to read the atlas, with a cup of chai" },
    { src: "/blog/atlas-vol-1-issue-1/page-3.webp", alt: "Atlas Issue 1, page 3: power transmission and grid, the story and key numbers" },
    { src: "/blog/atlas-vol-1-issue-1/page-4.webp", alt: "Atlas Issue 1, page 4: power transmission and grid, who gets paid at each step" },
  ],
  pdf: { file: "atlas-vol1-issue1.pdf", downloadName: "india-build-out-atlas-vol1-issue1.pdf", bytes: 2712536 },
};
