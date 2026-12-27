import type { IpoReport } from "./types";

// Ekkaa Electronics (India) Ltd. Figures from the draft abridged prospectus on SEBI's site (the
// company's own summary of its DRHP dated 24 Sep 2026; restated financial information and the Frost &
// Sullivan industry report it commissioned) unless a field names another source. Per-product capacity,
// Ganaur plant utilisation and the reservation split are from Chittorgarh's and Angel One's summaries of
// the DRHP. SEBI's observations (23 Dec 2026) are as reported by IPO Guru from SEBI's processing-status
// list and by Kotak Neo. No price band or dates yet. Status as of 27 Dec 2026.
export const ekkaaElectronics: IpoReport = {
  slug: "ekkaa-electronics",
  name: "Ekkaa Electronics",
  legalName: "Ekkaa Electronics (India) Limited",
  icon: "EKK",
  sectorLabel: "Consumer electronics contract manufacturing",
  sectorSlug: "consumerbrands",
  tagline: "A Noida maker of LED TVs and appliances for other brands, planning a ₹725 Cr issue to repay debt and fund working capital",
  asOf: "Dec 2026",

  status: {
    stage: "approved",
    label: "SEBI approved",
    detail:
      "The DRHP is dated 24 Sep 2026 and went up on SEBI's site on 1 Oct. SEBI issued its observations on 23 Dec 2026 (IPO Guru, from SEBI's processing-status list; Kotak Neo), which lets the company file a red herring prospectus within 12 months. No price band, lot size or dates have been announced, and a pre-IPO placement of up to ₹105 Cr may reduce the fresh issue.",
  },
  timeline: [
    { date: "24 Sep 2026", event: "DRHP dated: fresh issue up to ₹525 Cr + offer for sale up to ₹200 Cr", done: true },
    { date: "1 Oct 2026", event: "DRHP and draft abridged prospectus published on SEBI's site", done: true },
    { date: "23 Dec 2026", event: "SEBI observations issued (reported by IPO Guru and Kotak Neo)", done: true },
    { date: "By 23 Dec 2027", event: "Red herring prospectus with price band and dates, within the 12-month window", done: false },
  ],

  issue: {
    size: "Up to ₹725 Cr (as filed)",
    totalCr: 725,
    freshCr: 525,
    ofsCr: 200,
    priceBand: null,
    lotSize: null,
    faceValue: "₹5",
    valuation: null,
    valuationCr: null,
    reservation: "QIB at least 75% · NII up to 15% · Retail up to 10% (Regulation 6(2) issue)",
    exchanges: "NSE, BSE",
    leadManagers: ["Motilal Oswal Investment Advisors", "Shannon Advisors (marketing only)"],
    registrar: "Bigshare Services",
  },

  stance: {
    label: "Fast growth, short record",
    tone: "neutral",
    line: "Revenue rose 146% in FY26 to ₹1,221.8 Cr, but the business was built up over only two years, LED TVs are 72% of sales, ten customers give two-thirds of revenue and operations used cash in each of the last three years.",
  },
  keyStats: [
    { label: "Issue size (as filed)", value: "₹725 Cr", sub: "₹525 Cr fresh + ₹200 Cr offer for sale by two promoters" },
    { label: "Revenue from operations, FY26", value: "₹1,221.8 Cr", sub: "+146% YoY; ₹496.5 Cr in FY25 and almost nil in FY24" },
    { label: "Profit after tax, FY26", value: "₹65.4 Cr", sub: "5.35% margin; EBITDA ₹114.5 Cr (9.37%)" },
    { label: "LED TVs' share of revenue, FY26", value: "71.78%", sub: "Top 10 customers 65.77%, top 5 52.43%" },
  ],
  thesis: [
    {
      title: "It designs and builds what other brands sell",
      body: "Ekkaa makes LED TVs, semi-automatic washing machines, air coolers, speakers and cooktops that retail brands and online platforms sell under their own names. The Frost & Sullivan report in the draft calls it the fastest growing business-to-business design manufacturer among its peers, on FY26 revenue growth of about 146%.",
    },
    {
      title: "A very young set of numbers",
      body: "Restated revenue was ₹0.07 Cr in FY24, ₹496.5 Cr in FY25 and ₹1,221.8 Cr in FY26, the year it bought Ekkaa Electronics Industries. Because the profit record is short, the issue comes under Regulation 6(2), which sends at least 75% of it to institutions and at most 10% to retail investors.",
    },
    {
      title: "Most of the new money repays debt",
      body: "Of the ₹525 Cr fresh issue, ₹225 Cr is to repay borrowings (₹308.8 Cr at Mar 2026) and ₹150 Cr is for working capital. The ₹200 Cr offer for sale goes to two promoters, Chandra Prakash Gupta and Madhuri Gupta, whose average cost was ₹19.87 and ₹17.53 a share.",
    },
  ],

  business: {
    narrative: [
      "Ekkaa Electronics (India) was incorporated in 2021 and works as an original design manufacturer and original equipment manufacturer: it designs, sources, builds, packs and assembles products for customers who sell them under their own labels. It has in-house electrical and mechanical design, and also makes the metal back covers and casings for its LED TVs. All revenue comes from India.",
      "It runs three plants: Noida (14,760 sq m, 36.87 lakh units a year), Ganaur (39,254.5 sq m, 5.48 lakh units) and Sonipat (1,800 sq m, 9.65 lakh units), together 51.99 lakh units a year at 31 Mar 2026. The draft says it had over 450 customers across 20 states and union territories at that date, with reach into smaller cities; it had 214 employees in Jul 2026 (Chittorgarh's summary of the DRHP).",
      "The restated accounts are standalone for FY24 and FY25 and consolidated for FY26, when it acquired Ekkaa Electronics Industries Private Limited. The draft therefore also gives unaudited pro forma figures as if the two had been together throughout: revenue of ₹433.7 Cr, ₹709.3 Cr and ₹1,263.1 Cr for FY24 to FY26.",
    ],
    segments: [
      { title: "LED televisions", metric: "71.78% of FY26 revenue", body: "The main product (72.71% of revenue in FY25). Installed capacity of 28.22 lakh sets a year at 31 Mar 2026 (Chittorgarh and Angel One summaries of the DRHP)." },
      { title: "Semi-automatic washing machines", metric: "9.80% of FY26 revenue", body: "Semi-automatic washing machines and washers, with installed capacity of 3.3 lakh units a year." },
      { title: "Air coolers, speakers, cooktops and others", metric: "15.12% of FY26 revenue", body: "Newer lines made at Ganaur. Plant use there was low in FY26: multimedia speakers 2.33%, induction and infrared cooktops 10.50% and air coolers 15.94% of capacity (Angel One's summary of the DRHP)." },
      { title: "Customers", metric: "Top 5: ₹640.6 Cr, 52.43% of FY26 revenue", body: "Retail-facing brands, institutional buyers and online platforms. The top 10 gave 65.77% of FY26 revenue, down from 80.35% in FY25." },
    ],
    mix: {
      title: "Share of FY26 revenue from operations",
      source: "Draft abridged prospectus (DRHP dated 24 Sep 2026); it itemises 96.7%, the balance is shown as not itemised",
      slices: [
        { label: "LED televisions", value: 71.78 },
        { label: "Semi-automatic washing machines", value: 9.8 },
        { label: "Other products", value: 15.12 },
        { label: "Balance not itemised in the draft summary", value: 3.3 },
      ],
    },
  },

  industry: {
    narrative: [
      "The Frost & Sullivan report in the draft puts India's consumer durables market at about ₹2.06L Cr in FY26, up from about ₹1.20L Cr in FY21 (about 11.3% a year), and expects about ₹3.43L Cr by FY30. It names rising household incomes, urbanisation, brands outsourcing more of their production, costlier models and government support such as production-linked incentives and Make in India as the drivers.",
      "The part Ekkaa works in, products designed and made by a contract manufacturer, grew faster: from about ₹11,390 Cr in FY21 to about ₹24,900 Cr in FY26 (about 16.9% a year), with about ₹51,380 Cr projected for FY30. LED TVs are the largest outsourced category. The report lists Dixon Technologies, PG Electroplast, Amber Enterprises and Epack Durables as comparable outsourced manufacturers.",
    ],
    chart: {
      title: "India's consumer durables market",
      unit: "₹ L Cr",
      source: "Frost & Sullivan report in the Ekkaa Electronics draft abridged prospectus; FY30 is a projection",
      points: [
        { label: "FY21", value: 1.204 },
        { label: "FY26", value: 2.055 },
        { label: "FY30P", value: 3.433, projected: true },
      ],
    },
    snapshot: [
      { label: "Consumer durables market growth, FY21-26", value: "~11.3% a year; ~13.7% a year projected to FY30", tone: "pos" },
      { label: "Design-manufacturing (ODM) market, FY26", value: "~₹24,900 Cr, up from ~₹11,390 Cr in FY21 (~16.9% a year)", tone: "pos" },
      { label: "ODM market, FY30 projection", value: "~₹51,380 Cr (~19.9% a year)", tone: "pos" },
      { label: "LED TV outsourced manufacturing opportunity", value: "~₹16,670 Cr in FY25; ~₹32,180 Cr projected for FY30", tone: "neutral" },
      { label: "Outsourced opportunity, select durables", value: "~₹36,550 Cr in FY25; ~₹64,170 Cr projected for FY30 (~11.9% a year)", tone: "neutral" },
    ],
  },

  financials: {
    source: "Restated financial information in the draft abridged prospectus (DRHP dated 24 Sep 2026): standalone for FY24 and FY25, consolidated for FY26",
    years: [
      { label: "FY24", revenue: 0.07, ebitda: -0.41, pat: -4.05 },
      { label: "FY25", revenue: 496.51, ebitda: 55.4, pat: 23.55 },
      { label: "FY26", revenue: 1221.76, ebitda: 114.53, pat: 65.38 },
    ],
    note: "FY24 had almost no sales, so growth rates off it mean little. FY26 includes Ekkaa Electronics Industries, acquired that year; on the unaudited pro forma basis (both together in all years) revenue was ₹433.7 Cr, ₹709.3 Cr and ₹1,263.1 Cr and profit ₹2.1 Cr, ₹35.4 Cr and ₹70.7 Cr. Cash from operations was negative in all three years: -₹15.3 Cr, -₹64.1 Cr and -₹28.7 Cr.",
  },

  kpi: {
    title: "Installed manufacturing capacity",
    unit: "lakh units a year",
    source: "Draft abridged prospectus KPIs (chartered engineer certificate, 24 Sep 2026); FY24 and FY25 standalone, FY26 consolidated",
    points: [
      { label: "FY24", value: 18.57 },
      { label: "FY25", value: 36.27 },
      { label: "FY26", value: 51.99 },
    ],
  },
  ratios: [
    { label: "EBITDA margin, FY26", value: "9.37% (11.16% in FY25)", tone: "neutral" },
    { label: "Gross profit margin, FY26", value: "16.98% (17.40% in FY25)", tone: "neutral" },
    { label: "PAT margin, FY26", value: "5.35% (4.74% in FY25)", tone: "neutral" },
    { label: "Return on net worth, FY26", value: "25.99% (61.62% in FY25, on a much smaller base)", tone: "neutral" },
    { label: "Return on capital employed, FY26", value: "18.00% (12.93% in FY25)", tone: "neutral" },
    { label: "Net worth, Mar 2026", value: "₹251.5 Cr (₹38.2 Cr a year earlier)", tone: "pos" },
    { label: "Total borrowings, Mar 2026", value: "₹308.8 Cr (₹322.6 Cr a year earlier)", tone: "neg" },
    { label: "Cash from operations, FY26", value: "-₹28.7 Cr (-₹64.1 Cr in FY25)", tone: "neg" },
  ],

  useOfProceeds: [
    { label: "Repay or prepay certain borrowings (all in FY27)", valueCr: 225 },
    { label: "Working capital (₹20 Cr in FY27, ₹130 Cr in FY28)", valueCr: 150 },
  ],
  proceedsNote:
    "The draft names uses for ₹375 Cr of the ₹525 Cr fresh issue; the rest, after issue expenses, is for general corporate purposes, capped at 25% of gross proceeds and fixed only once the price is set. A pre-IPO placement of up to ₹105 Cr, if done, comes off the fresh issue. The ₹200 Cr offer for sale goes to the two selling promoters, not the company. Preference shares now outstanding convert into up to 1.57 crore equity shares before the red herring prospectus, which will lower the holdings shown here.",
  shareholding: [
    { holder: "Sagar Gupta (promoter, managing director)", pct: 50.05 },
    { holder: "Madhuri Gupta (promoter, executive director)", pct: 13.47 },
    { holder: "Chandra Prakash Gupta (promoter, chairman)", pct: 12.4 },
    { holder: "Promoter group (three family trusts and relatives)", pct: 22.35 },
    { holder: "Public shareholders", pct: 1.73 },
  ],
  sellers: [
    { name: "Chandra Prakash Gupta (promoter, chairman)", detail: "Up to ₹100 Cr of shares; average cost ₹19.87 a share." },
    { name: "Madhuri Gupta (promoter, executive director)", detail: "Up to ₹100 Cr of shares; average cost ₹17.53 a share." },
  ],

  peers: [
    { name: "Dixon Technologies", ticker: "DIXON", note: "Named in the draft's industry report; India's largest contract maker of TVs, phones and appliances, many times Ekkaa's size." },
    { name: "PG Electroplast", ticker: "PGEL", note: "Named in the draft's industry report; contract maker of TVs, washing machines, air conditioners and coolers." },
    { name: "Amber Enterprises India", ticker: "AMBER", note: "Named in the draft's industry report; mainly air conditioners and their components, plus electronics." },
    { name: "Epack Durables", ticker: "EPACK", note: "Named in the draft's industry report; contract maker of room air conditioners and small appliances." },
  ],
  valuationNote:
    "There is no price band yet, so the issue cannot be compared on price. When the band comes, set its multiple of FY26 profit (₹65.4 Cr) and revenue (₹1,221.8 Cr) against the four contract manufacturers in the table, all of which are far larger and have longer records.",

  strengths: [
    { title: "Design to delivery under one roof", body: "It handles product design, sourcing, manufacturing, packaging and assembly itself, with in-house electrical and mechanical design teams." },
    { title: "Several products, built to order", body: "LED TVs, washing machines, air coolers, speakers and cooktops, tailored to each customer, so one brand can buy more than one category." },
    { title: "A wide and growing customer list", body: "Over 450 customers across 20 states and union territories at Mar 2026, and the top 10 customers' share of revenue fell from 80.35% to 65.77% in a year." },
    { title: "Plants with their own component lines", body: "Three plants near Delhi with 51.99 lakh units of yearly capacity, making metal back covers and casings in-house, plus technology tie-ups and long supplier relationships." },
  ],
  risks: [
    { risk: "Product concentration: LED TVs were 71.78% of FY26 revenue and 72.71% in FY25, so a slowdown or price fall in TVs hits most of the business", mitigant: "Washing machines (9.80%) and other products (15.12%) are growing lines, with separate capacity at Ganaur", severity: "high" },
    { risk: "Customer concentration: the top 10 customers gave 65.77% of FY26 revenue and the top five 52.43%", mitigant: "The top 10 share was 80.35% a year earlier, and the customer count is above 450", severity: "high" },
    { risk: "Supplier concentration: one supplier gave 46.94% of FY26 raw material and component purchases, the top five 69.74%, and some parts come from outside India", mitigant: "The draft cites long-standing relationships with its suppliers and technology partners", severity: "high" },
    { risk: "Cash and debt: operations used cash in FY24, FY25 and FY26, borrowings were ₹308.8 Cr against net worth of ₹251.5 Cr, and the business needs heavy working capital", mitigant: "₹225 Cr of the fresh issue repays debt and ₹150 Cr funds working capital", severity: "medium" },
    { risk: "Short record: FY24 had almost no revenue, FY26 includes a business acquired that year, and the pro forma figures are unaudited; two tax cases against the promoters involve ₹40.8 Cr", mitigant: "The draft reports no auditor qualifications left unadjusted in the restated accounts", severity: "medium" },
  ],

  outlook: {
    bull: "Brands keep outsourcing TV and appliance production, the newer Ganaur lines fill up, debt falls after the issue and margins hold near FY26 levels as the customer base widens.",
    base: "The red herring prospectus arrives in 2027, growth slows from FY26's pace as the base gets bigger, LED TVs stay the bulk of sales and working capital keeps absorbing much of the cash earned.",
    bear: "A large customer or the main supplier is lost, TV prices or demand weaken, working capital keeps rising and thin contract-manufacturing margins shrink.",
  },
  sources: [
    { title: "Ekkaa Electronics (India) Limited - DRHP filing page", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/oct-2026/ekkaa-electronics-india-limited-drhp_104862.html", year: "2026" },
    { title: "Ekkaa Electronics (India) Limited - Draft Abridged Prospectus", source: "SEBI", url: "https://www.sebi.gov.in/sebi_data/commondocs/oct-2026/EKKAA%20ELECTRONICS%20AP_p.pdf", year: "2026" },
    { title: "Ekkaa Electronics IPO: ₹725 Cr issue and DRHP details", source: "IPO Guru", url: "https://www.ipoguru.in/ipo/ekkaa-electronics-india-ipo", year: "2026" },
    { title: "IPO filings, week to 26 December 2026", source: "IPO Guru", url: "https://www.ipoguru.in/news/ipo-filings-week-26-december-2026-quest-global", year: "2026" },
    { title: "Ekkaa Electronics (India) IPO details", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/ekkaa-electronics-ipo/3287/", year: "2026" },
    { title: "Ekkaa Electronics (India) IPO details", source: "Angel One", url: "https://www.angelone.in/ipo/ekkaa-electronics-india-ipo", year: "2026" },
  ],
};
