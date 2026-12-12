import type { BlogPost } from "../types";

// India Build-Out Atlas, Vol 1, Issue 2. Written from media/atlas/issues/2/*.mjs; every figure is as
// printed in media/out/atlas/atlas-vol1-issue2.html ("figures as of 4 Dec 2026" on the cover).
export const atlasVol1Issue2: BlogPost = {
  slug: "atlas-vol-1-issue-2",
  title: "From metal to motion",
  date: "2026-12-06",
  tags: ["Atlas"],
  kicker: "Atlas · Vol 1, Issue 2",
  summary:
    "Steel, machines, vehicles, trains and ships: how India makes things that move, how each industry works, what moves it, and who earns at each step.",
  cover: { src: "/blog/atlas-vol-1-issue-2/cover.webp", alt: "Cover of the India Build-Out Atlas, Volume 1, Issue 2: From metal to motion" },
  figuresAsOf: "2026-12-04",
  sections: [
    {
      heading: "Steel goes in at one end; cars, trains and ships come out at the other",
      paragraphs: [
        "Most of what India builds and drives starts as iron ore and coal. Steel mills turn them into sheets, bars and plates. Machine makers turn steel into the presses, robots and tools that factories run on, and those factories make the two-wheelers, cars, trucks, electric cars, coaches and warships people actually see. Each industry here buys from the ones upstream of it, so a change at the start of the line travels all the way down.",
        "A few forces run through all six. When India spends more on roads, factories and power, steel and machinery orders fill first and the rest follow. The government is a big buyer of trains, metro coaches and warships, so budgets and tenders matter. Steel, aluminium and copper prices set the cost base for every industry after them. And batteries, motors and power electronics are bringing new suppliers into vehicles.",
        "Each industry gets four pages in the PDF: the story and the numbers, how it works and what moves it, who gets paid at each step, and recent company news.",
      ],
    },
    {
      heading: "Steel & metals",
      paragraphs: [
        "Steel and metals companies dig up rock, coal or scrap, melt it and shape it into the plates, bars, pipes and sheets that every other industry builds with. Most of them earn the gap between the metal's price and what the ore, coal and power cost, so owning cheap inputs matters as much as selling more.",
        "India made 168.4 Mt of crude steel in FY26, up 10.7%, and steel use grew 7.5% in April–October 2026, ahead of output. Building and infrastructure take about two-thirds of it, and mills are building from about 223 Mt of capacity towards 300 Mt by 2030.",
        "Aluminium, zinc and copper makers keep ₹29 of every ₹100 of sales, the most of any step: they turn 19% of the covered companies' sales into 66% of the profit, helped by owning their own mines and power.",
      ],
      link: { href: "/sector/metals", label: "Explore steel & metals" },
    },
    {
      heading: "Industrial machinery",
      paragraphs: [
        "Industrial machinery is the business of making the machines that build and make everything else: cranes, earthmovers, pumps and compressors, and the bearings and gearboxes inside them. The first sale is only the start, since spares and service often earn more than the new machine.",
        "Factories and building sites are ordering again. Capital goods output rose 16.2% over April–October 2026, faster than any other group in the official output index, and sales of construction machines in India grew 23% in July–September. On 25 Nov the Cabinet approved an ₹11,000 Cr scheme for Indian makers of excavators, cranes and tunnel-boring machines.",
        "Mining wear parts make 3% of the sales but 8% of the profit, keeping ₹23 of every ₹100, because miners use them up and keep buying them.",
      ],
      link: { href: "/sector/machinery", label: "Explore industrial machinery" },
    },
    {
      heading: "Automobiles",
      paragraphs: [
        "A scooter, a tractor or a truck is a box of parts: a forged crankshaft, headlamps, brakes, bearings, tyres and a battery, mostly made by different companies and put together by the vehicle maker. Tyre, battery and oil makers keep earning for as long as the vehicle runs.",
        "India sold a record 2.83 crore vehicles in FY26, up 10.4%, with every segment at a new high, helped by lower GST from September 2025. Exports grew faster still: two-wheelers +23.4% and passenger vehicles +17.5%.",
        "Two-wheeler makers earn 23% of the profit from 11% of the sales, keeping ₹13 of every ₹100, the most among steps with several companies.",
      ],
      link: { href: "/sector/autos", label: "Explore automobiles" },
    },
    {
      heading: "Electric 4-wheelers",
      paragraphs: [
        "A cab driver who charges overnight pays about ₹1–1.5 a kilometre to run an electric car, against ₹6–7 on petrol. Under the floor sits a battery that makes up 35–40% of the car's cost, with a motor, power electronics and thick high-voltage cables around it. Each of those parts is a business of its own.",
        "Electric car sales grew about 84% in FY26, to roughly 2 lakh cars, and their share of car sales rose from about 1% in FY23 to about 4.3%. Battery cells are the next part to be made at home, with Indian cell factories ramping up.",
        "Motor and electronics makers earn 36% of the profit, and the software firms that write battery-control and vehicle code keep ₹12 of every ₹100 of sales.",
      ],
      link: { href: "/sector/ev4w", label: "Explore electric 4-wheelers" },
    },
    {
      heading: "Railways & rolling stock",
      paragraphs: [
        "Behind one Vande Bharat trip sit forged wheels and bearings, electric motors and brakes, the Kavach system that stops trains running into each other, the factory that builds the coach, the firm that laid the track and the state-owned lender that paid for the train. Each of them is paid from the same railway budget.",
        "The Budget has set a record ₹2.93 lakh crore for railway building in FY27, about 10.5% more than FY26. With about 99% of broad-gauge lines already electric, the new money is moving from laying track to buying trains, safety systems and parts.",
        "Signalling and safety makers keep ₹22 of every ₹100 of sales, the most among the steps where it can be measured; the railway's own funding and service companies earn 48% of the profit.",
      ],
      link: { href: "/sector/railways", label: "Explore railways & rolling stock" },
    },
    {
      heading: "Naval shipbuilding",
      paragraphs: [
        "A frigate takes six to eight years to go from contract to sea. Steel plates are welded into a hull, engines and pumps are lowered in, and radars, sonars and missiles are fitted. By the time the Navy commissions it, many companies have been paid, not just the shipyard, and more of them are now Indian.",
        "About 60 warships are being built in Indian yards, on the way to a Navy of 175–200 ships. The FY27 budget raised defence capital spending 21.8% to ₹2.19 lakh crore, and defence production reached a record ₹1.78 lakh crore in FY26.",
        "Radar and electronics makers keep ₹22 of every ₹100 of sales, the most of any step; shipyards, which buy in much of what they fit, keep ₹16.",
      ],
      link: { href: "/sector/naval", label: "Explore naval shipbuilding" },
    },
  ],
  previews: [
    { src: "/blog/atlas-vol-1-issue-2/page-2.webp", alt: "Atlas Issue 2, page 2: how the six industries connect, side by side" },
    { src: "/blog/atlas-vol-1-issue-2/page-4.webp", alt: "Atlas Issue 2, page 4: steel and metals, the story and key numbers" },
    { src: "/blog/atlas-vol-1-issue-2/page-6.webp", alt: "Atlas Issue 2, page 6: steel and metals, who gets paid at each step" },
  ],
  pdf: { file: "atlas-vol1-issue2.pdf", downloadName: "india-build-out-atlas-vol1-issue2.pdf", bytes: 5521137 },
};
