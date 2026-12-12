import type { BlogPost } from "../types";

// India Build-Out Atlas, Vol 1, Issue 3. Written from media/atlas/issues/3/*.mjs; every figure is as
// printed in media/out/atlas/atlas-vol1-issue3.html ("figures as of 11 Dec 2026" on the cover).
export const atlasVol1Issue3: BlogPost = {
  slug: "atlas-vol-1-issue-3",
  title: "Six industries, one at a time",
  date: "2026-12-12",
  tags: ["Atlas"],
  kicker: "Atlas · Vol 1, Issue 3",
  summary:
    "Energy generation, chemicals, pharmaceuticals, hospitals, insurance and real estate: how each one works, what moves it, and who earns at each step.",
  cover: { src: "/blog/atlas-vol-1-issue-3/cover.webp", alt: "Cover of the India Build-Out Atlas, Volume 1, Issue 3: Six industries, one at a time" },
  figuresAsOf: "2026-12-11",
  sections: [
    {
      heading: "Six industries, each read on its own",
      paragraphs: [
        "This issue covers six industries that matter to Indian investors in their own right: energy generation, chemicals and agrochem, pharmaceuticals, hospitals and healthcare, insurance and real estate. Each chapter stands alone, so read them in any order.",
        "Every chapter explains how the industry makes money, what moves it and which numbers to compare, then shows who gets paid at each step. A table at the start puts the six side by side, worked out the same way for each.",
      ],
    },
    {
      heading: "Energy generation",
      paragraphs: [
        "On a hot evening, millions of air conditioners switch on together. The sun has set, so that power comes mostly from coal plants and dams, and more and more from big batteries charged with daytime solar. Most producers sell their power on long contracts to state electricity distributors, so what a plant costs to build and finance matters as much as how much it runs.",
        "India's power demand rose 11.7% in April–October 2026, and clean sources passed 55% of its ~563 GW of capacity on 31 October. Storage is the next build-out: in November the Cabinet approved ₹14,500 Cr of support for 92 GWh of grid-scale storage.",
        "Hydro power producers keep ₹30 of every ₹100 of sales, the most of any step, because a dam has no fuel bill. Coal and gas power producers bring in the largest share of sales, up to 67%, and of profit, up to 74%.",
      ],
      link: { href: "/sector/energy", label: "Explore energy generation" },
    },
    {
      heading: "Chemicals & agrochem",
      paragraphs: [
        "Urea on a wheat field, a bottle of weed killer, cooling gas for an air conditioner, glue for a cupboard: each started life in a chemical plant, made from gas, crude oil, salt or minerals. What a maker keeps is the difference between its selling price and the cost of its oil, gas and power, so owning the raw materials and the process decides who earns more.",
        "With Gulf shipping disrupted since March 2026, Asian plants cut output, and Indian makers that own their raw materials sold more at better margins, with record July–September quarters. The Cabinet also raised the rabi (winter-crop) 2026-27 fertiliser subsidy by about 64% to ₹62,370 Cr.",
        "Chemical tank terminals keep ₹16 of every ₹100 of sales, the most of any step, on steady storage fees. Contract and consumer chemistry turns up to 14% of the sales into up to 26% of the profit, on innovator contracts and brands that are hard to copy.",
      ],
      link: { href: "/sector/chemicals", label: "Explore chemicals & agrochem" },
    },
    {
      heading: "Pharmaceuticals",
      paragraphs: [
        "The chemical that does the work in a tablet is built step by step in a chemical plant, pressed into tablets in another factory, packed, and carried to the chemist by a distributor. India is the world's largest supplier of generic medicines by volume, and about half the industry's revenue comes from exports.",
        "Indians spent ₹24,212 Cr on medicines in October 2026, 12.2% more than a year earlier. Exports reached US$18.9bn in April–October, up 5.7%, and contract chemistry is growing as drug makers move work from China.",
        "Drug ingredient makers and India medicine brands both keep ₹18 of every ₹100 of sales, the most of any step. The brands turn 29% of the sales into 39% of the profit, helped by doctors' loyalty to familiar names.",
      ],
      link: { href: "/sector/pharma", label: "Explore pharmaceuticals" },
    },
    {
      heading: "Hospitals & healthcare",
      paragraphs: [
        "A planned heart procedure brings in blood tests at the lab, a scan, a stent from a device maker, medicines from the hospital pharmacy, and at discharge a bill that goes to an insurer. A hospital earns most when its beds are full and its cases are complex, and who pays the bill decides how steadily the money comes in.",
        "Large hospital chains filled 67–77% of their beds in July–September 2026, up 1–4 points. More of the bill is now paid by insurance: health premiums rose about 17% to ~₹1.37 lakh crore in FY26 once individual policies became free of GST. India still has only about 16 hospital beds per 10,000 people, so well-run new hospitals still fill up.",
        "Labs and scan centres keep ₹17 of every ₹100 of sales, more than any other step that sells care or supplies, since a test needs a machine and a technician rather than a bed.",
      ],
      link: { href: "/sector/hospitals", label: "Explore hospitals & healthcare" },
    },
    {
      heading: "Insurance",
      paragraphs: [
        "Insurers collect premiums upfront and pay claims later, so they earn on what is left after claims and costs, and on investing the money in between. Around them sit the bank or app that sold the policy, a reinsurer that shares the biggest risks and a claims handler that checks the bill.",
        "In India, premiums add up to just 3.7% of GDP, so most people are still under-covered and insurers have a long runway. Standalone health insurers grew premiums 29.2% in April–October 2026, and life insurers collected ₹42,914 Cr from new policies in October, 26.2% more than a year earlier.",
        "For an insurer, sales means premiums plus the income on the money it invests. Life insurers bring in 88% of the sales and 80% of the profit, because their policies run for decades and build up a lot of invested money; online marketplaces grew sales the fastest, +40%.",
      ],
      link: { href: "/sector/insurance", label: "Explore insurance" },
    },
    {
      heading: "Real estate",
      paragraphs: [
        "A family pays for a new flat in instalments while the tower goes up, a contractor pours cement and steel, and across town an office tower collects rent from a global company's tech centre. Real estate is all of these: developers who sell homes before they are built, landlords who collect rent, and the material makers and lenders behind them.",
        "India leased a record 66.4 million sq ft of offices in January–September 2026, 8% more than a year earlier, with global companies' tech centres taking about 42%. Sales of ₹2–5 Cr homes grew 19% over the same nine months, and a home sold today keeps material makers busy for years.",
        "Land and home developers keep ₹23 of every ₹100 of sales as profit, the most among the makers, builders and landlords, since much of their value is made on land bought or approved cheaply.",
      ],
      link: { href: "/sector/realestate", label: "Explore real estate" },
    },
  ],
  previews: [
    { src: "/blog/atlas-vol-1-issue-3/page-2.webp", alt: "Atlas Issue 3, page 2: the six industries side by side" },
    { src: "/blog/atlas-vol-1-issue-3/page-12.webp", alt: "Atlas Issue 3, page 12: pharmaceuticals, the story and key numbers" },
    { src: "/blog/atlas-vol-1-issue-3/page-14.webp", alt: "Atlas Issue 3, page 14: pharmaceuticals, who gets paid at each step" },
  ],
  pdf: { file: "atlas-vol1-issue3.pdf", downloadName: "india-build-out-atlas-vol1-issue3.pdf", bytes: 5936895 },
};
