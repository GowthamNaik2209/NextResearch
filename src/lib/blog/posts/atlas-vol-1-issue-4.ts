import type { BlogPost } from "../types";

// India Build-Out Atlas, Vol 1, Issue 4. Written from media/atlas/issues/4/*.mjs; every figure is as
// printed in media/out/atlas/atlas-vol1-issue4.html ("figures as of 18 Dec 2026" on the cover).
export const atlasVol1Issue4: BlogPost = {
  slug: "atlas-vol-1-issue-4",
  title: "From chip plants to fighter jets",
  date: "2026-12-21",
  tags: ["Atlas"],
  kicker: "Atlas · Vol 1, Issue 4",
  summary:
    "Semiconductors, 5G and 6G telecom, IT services, consumer internet and aerospace: how each one works, what moves it, and who earns at each step.",
  cover: { src: "/blog/atlas-vol-1-issue-4/cover.webp", alt: "Cover of the India Build-Out Atlas, Volume 1, Issue 4: Five industries, one at a time" },
  figuresAsOf: "2026-12-18",
  sections: [
    {
      heading: "Five industries, each read on its own",
      paragraphs: [
        "This issue covers five industries that matter to Indian investors in their own right: semiconductors, 5G and 6G telecom, IT services, consumer internet and aerospace. Each chapter stands alone, so read them in any order.",
        "Every chapter explains how the industry makes money, what moves it and which numbers to compare, then shows who gets paid at each step. A table at the start puts the five side by side, worked out the same way for each.",
      ],
    },
    {
      heading: "Semiconductors",
      paragraphs: [
        "The phone in your pocket carries dozens of chips. Each was designed by engineers, printed onto a silicon wafer in a factory called a fab, then cut, sealed in a package and tested. India uses roughly US$45–50bn of chips a year and imports more than 90% of them, and its build-out starts with packaging plants, which are quicker and cheaper to build than fabs.",
        "Five of the 12 plants approved under India's first chip scheme now produce, all packaging plants. Tata's ₹27,000 Cr Assam plant began pilot runs in October 2026, and in November the government opened applications for Semicon 2.0, a ₹1.27L Cr scheme for fabs, packaging, machines and materials.",
        "Gas and chemical suppliers keep ₹21 of every ₹100 of sales, the most of any step, and earn 57% of the profit. Their figures cover whole businesses in which chip plants are a new customer, but that work is sticky: a plant that has approved a supplier's purity rarely switches.",
      ],
      link: { href: "/sector/semiconductors", label: "Explore semiconductors" },
    },
    {
      heading: "5G and 6G telecom",
      paragraphs: [
        "Watch a cricket match on your phone on a moving train and the picture rarely stops. The video reaches you through radio gear on a nearby tower, joined to the network by optical fibre and kept running by batteries when grid power goes. The operator sends the bill, but the tower, the fibre, the radio gear and its power often come from other companies, each paid in its own way.",
        "Ericsson expects 5G to reach about 57 Cr subscriptions, 44% of India's mobile connections, by the end of 2026, with a smartphone using about 41 GB of data a month. Airtel and Jio lifted monthly revenue per user to ₹271 and ₹219 in July–September without an industry-wide price rise.",
        "Mobile operators bring in 76% of the sales and 84% of the profit, not counting Vodafone Idea's one-off FY26 profit. Tower companies follow with 15% of the sales and keep ₹10 of every ₹100 as profit, earned as monthly rent from operators; site builders grew sales fastest, by 19%.",
      ],
      link: { href: "/sector/telecom5g", label: "Explore 5G and 6G telecom" },
    },
    {
      heading: "IT services & GCCs",
      paragraphs: [
        "When a bank in New York approves a loan or a US clinic sends a bill to an insurer, the software and paperwork behind it are often run from an office in Bengaluru, Pune or Chennai. India's tech industry earns about $315 bn a year, about 78% of it from clients abroad, and more than 2,100 global companies run their own centres in India.",
        "Clients keep signing big contracts: TCS booked $9.6 bn and Infosys $5.2 bn of large deals in July–September 2026, though revenue grows slowly as AI resets prices. India's global capability centres grew from $64.6 bn of revenue in FY24 to $98.4 bn in FY26.",
        "Large services firms keep ₹15 of every ₹100 of sales and bring in 77% of the sales and 84% of the profit, helped by scale and doing most of the work in India. Mid-size services firms grew sales 15% in FY26, faster than the large firms' 7%.",
      ],
      link: { href: "/sector/itservices", label: "Explore IT services & GCCs" },
    },
    {
      heading: "Consumer internet",
      paragraphs: [
        "Tap an app at 9 pm and a packet of milk reaches the door ten minutes later. Behind that tap, a neighbourhood warehouse packed the order, a rider carried it, UPI moved the money in seconds, and a brand may have paid the app to show its milk first. About 290–300 million Indians shop online, still only about 30% of internet users, so most growth comes from first-time buyers in smaller towns.",
        "UPI handled a record 25.47 billion payments in October 2026, up 23% on a year earlier. Blinkit's order value grew about 79% in July–September with a positive operating result, while Swiggy, Meesho and other large apps are still investing ahead of profit.",
        "Food and grocery delivery apps bring in 41% of the sales and shopping apps 21%. Businesses that sell to every app keep more of each sale: ad, messaging and seller software makes 7% of the sales but 26% of the profit, keeping ₹11 of every ₹100.",
      ],
      link: { href: "/sector/consumerinternet", label: "Explore consumer internet" },
    },
    {
      heading: "Aerospace & MRO",
      paragraphs: [
        "Look out of the window on your next flight at the engine on the wing. The aircraft was built abroad, but many of the parts inside need not be: Airbus and Boeing each buy roughly US$1bn or more a year from Indian suppliers. The work is slow to win and slow to lose, because a part, once approved, can stay on an aircraft model for decades.",
        "India made a record ₹1.78L Cr of defence equipment in FY26, up 15.6%, and defence exports grew more than four times, from ₹9,115 Cr in FY20 to ₹38,424 Cr in FY26. HAL has committed 16–18 Tejas Mk1A fighters by March 2027.",
        "Aircraft makers, almost all HAL, keep ₹27 of every ₹100 of sales, the most of any step, and bring in 59% of the sales and 82% of the profit on multi-decade orders. Special metals and castings makers grew sales by 31% in FY26.",
      ],
      link: { href: "/sector/aerospace", label: "Explore aerospace & MRO" },
    },
  ],
  pages: 24,
  pdf: { file: "atlas-vol1-issue4.pdf", downloadName: "india-build-out-atlas-vol1-issue4.pdf", bytes: 5225255 },
};
