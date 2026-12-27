import type { IpoReport } from "./types";

// Razorpay Software Ltd. Figures from the draft abridged prospectus of the UDRHP-I dated 2 Dec 2026
// (on SEBI's site; restated consolidated, with the Redseer report it cites) unless a field names
// another source. The confidential filing month, the SEBI observation date, the reported issue size,
// valuation and listing window are from Inc42 (Nov 2026) and are not company figures. No price band
// or dates yet. Status as of 28 Dec 2026.
export const razorpay: IpoReport = {
  slug: "razorpay",
  name: "Razorpay",
  legalName: "Razorpay Software Limited",
  icon: "RZP",
  sectorLabel: "Online payments & fintech",
  tagline: "India's largest online payment gateway by value processed; updated papers show a fresh issue of up to ₹2,700 Cr and a sale of 30.64 crore shares by investors and founders",
  asOf: "Dec 2026",

  status: {
    stage: "approved",
    label: "SEBI approved · UDRHP-I filed",
    detail:
      "Razorpay filed draft papers with SEBI through the confidential route in Jun 2026 and SEBI issued its observations on 3 Nov 2026 (both as reported by Inc42). The updated draft (UDRHP-I) is dated 2 Dec 2026: a fresh issue of up to ₹2,700 Cr plus an offer for sale of up to 30.64 crore shares. There is no price band and there are no dates yet; a Jan-Mar 2027 listing has been reported but not confirmed by the company.",
  },
  timeline: [
    { date: "Jun 2026", event: "Draft papers filed with SEBI through the confidential route (Inc42, reported)", done: true },
    { date: "3 Nov 2026", event: "SEBI observations issued (Inc42, reported)", done: true },
    { date: "2 Dec 2026", event: "UDRHP-I filed: fresh issue up to ₹2,700 Cr + OFS of up to 30.64 crore shares", done: true },
    { date: "Jan-Mar 2027", event: "Listing window (Inc42, reported; unconfirmed)", done: false },
  ],

  issue: {
    size: "Fresh issue up to ₹2,700 Cr + OFS of up to 30.64 crore shares; ₹5,000-6,000 Cr in all reported (Inc42, Nov 2026)",
    totalCr: null,
    freshCr: 2700,
    ofsCr: null,
    ofsShares: "30.64 crore shares (30,64,05,678), ~7% of fully diluted equity",
    priceBand: null,
    lotSize: null,
    faceValue: "₹2",
    valuation: "~US$5bn (about ₹47,000 Cr) reported by Inc42 in Nov 2026; not a company figure. Its last private round, in 2021, valued it at US$7.5bn (Inc42)",
    valuationCr: 47000,
    reservation: "QIB at least 75% · NII up to 15% · Retail up to 10% (Regulation 6(2) issue, as the company does not meet the profit track record test); an employee portion is planned",
    exchanges: "BSE, NSE",
    leadManagers: ["Axis Capital", "Citigroup Global Markets India", "J.P. Morgan India", "Kotak Mahindra Capital", "Goldman Sachs (India) Securities"],
    registrar: "KFin Technologies",
  },

  stance: {
    label: "Market leader, still loss-making",
    tone: "neutral",
    line: "Razorpay processed ₹16.17L Cr of payments in FY26 and its main India business turned a small operating profit in H1 FY27, but the group still lost ₹392 Cr in FY26 and used cash, and its new international and consumer businesses are where the losses now sit.",
  },
  keyStats: [
    { label: "Revenue from operations, FY26", value: "₹4,401 Cr", sub: "+16.9% YoY; H1 FY27 ₹2,408 Cr (+9.8%)" },
    { label: "Loss after tax, FY26", value: "₹392 Cr", sub: "from ₹1,225 Cr in FY25; H1 FY27 loss ₹170 Cr" },
    { label: "Payments processed, FY26", value: "₹16.17L Cr", sub: "452 crore transactions; +10.5% YoY by value" },
    { label: "Fresh issue", value: "Up to ₹2,700 Cr", sub: "plus an offer for sale of up to 30.64 crore shares" },
  ],
  thesis: [
    {
      title: "The leader in online payment acceptance comes to market",
      body: "The Redseer report in the UDRHP-I ranks Razorpay as India's largest payment gateway and aggregator by online payment value in FY26, and the fastest growing of scale by revenue between FY24 and FY26. 22.7 lakh merchants have signed up for online payments since it began and 4.3 lakh transacted in the year to Sep 2026.",
    },
    {
      title: "The core business has reached operating break-even; the new ones have not",
      body: "India B2B, 96% of revenue, earned ₹38.9 Cr of EBITDA before exceptional items in H1 FY27 after a ₹74 Cr loss a year earlier. International Payments lost ₹66.6 Cr and the Consumer app Pop lost ₹77.8 Cr on the same measure, so the group stayed in the red.",
    },
    {
      title: "Part capital raise, part exit for early investors",
      body: "The company would get up to ₹2,700 Cr, of which ₹1,695 Cr is earmarked for cloud, AI tools, overseas hiring and marketing. Tiger Global's fund, Ribbit Capital and Matrix Partners India are the biggest sellers in the 30.64 crore-share offer for sale; each founder sells up to 60 lakh shares and stays a promoter.",
    },
  ],

  business: {
    narrative: [
      "Razorpay, founded by Harshil Mathur and Shashank Kumar and incorporated in 2013, lets businesses accept and send money. Its main product is an online payment gateway and aggregator: a merchant plugs it into a website or app and can take UPI, cards, netbanking and wallets. It earns a fee on what it processes and pays part of that to banks and card networks, so gross profit (revenue less these direct costs) is the number the company manages to.",
      "Around that core it sells payouts and connected banking, in-store card machines and soundboxes, prepaid instruments and loyalty and marketing tools. It has started taking payments in Malaysia, Singapore, Thailand and the US, and in Jun 2025 bought Pop, a consumer payments and shopping app. Customers range from startups to large enterprises and government bodies; no customer was more than 10% of revenue in any period shown.",
    ],
    segments: [
      {
        title: "India B2B",
        metric: "₹2,317 Cr revenue, H1 FY27 (96.2%)",
        body: "Online payments, offline payments, payouts and loyalty and marketing, including cross-border payments. Gross profit ₹896 Cr and EBITDA before exceptional items of ₹38.9 Cr in H1 FY27.",
      },
      {
        title: "Online payments (within India B2B)",
        metric: "₹6.19L Cr processed, H1 FY27",
        body: "The payment gateway and aggregator: 184 crore transactions in the half year, up from 150 crore a year earlier, from 4.3 lakh merchants that transacted in the past 12 months.",
      },
      {
        title: "Payouts, in-store devices and prepaid",
        metric: "57 crore payout transactions, H1 FY27",
        body: "Bulk payouts and connected banking, 4.8 lakh live card machines and soundboxes, and 6.39 crore active prepaid payment instruments at Sep 2026 (1.51 crore a year earlier).",
      },
      {
        title: "International Payments",
        metric: "₹64.3 Cr revenue, H1 FY27 (2.7%)",
        body: "Payment acceptance and payouts outside India; ₹15,124 Cr processed in H1 FY27 against ₹5,647 Cr a year earlier, with an EBITDA loss before exceptional items of ₹66.6 Cr.",
      },
      {
        title: "Consumer (Pop)",
        metric: "₹26.9 Cr revenue, H1 FY27 (1.1%)",
        body: "A consumer payment and shopping app with co-branded credit cards, bought in Jun 2025; ₹1,630 Cr of merchandise value in H1 FY27 and an EBITDA loss before exceptional items of ₹77.8 Cr.",
      },
    ],
    mix: {
      title: "Revenue from operations by segment, H1 FY27",
      source: "UDRHP-I draft abridged prospectus (six months to 30 Sep 2026)",
      slices: [
        { label: "India B2B", value: 96.22 },
        { label: "International Payments", value: 2.67 },
        { label: "Consumer (Pop)", value: 1.12 },
      ],
    },
  },

  industry: {
    narrative: [
      "Payment gateways and aggregators sit between an online merchant and the banks. The Redseer report in the UDRHP-I says the value of merchant payments they handle grew from about ₹13.6L Cr in FY21 to about ₹49.7L Cr in FY26, roughly 29% a year, and projects ₹109-119L Cr by FY31, or 17-19% a year. UPI, with instant settlement and low cost, is the main driver.",
      "The base is still widening. Of 9.0-9.1 crore merchants in India in FY26, about 78% take digital payments, mostly through QR stickers and soundboxes, but only 30-40 lakh sell online; Redseer expects 60-80 lakh by FY31. Online retail, travel and food delivery together grew from about ₹3.5L Cr in FY21 to about ₹11.9L Cr in FY26.",
    ],
    chart: {
      title: "Merchant payments through payment gateways and aggregators",
      unit: "₹ lakh Cr",
      source: "Redseer report in the Razorpay UDRHP-I (FY31 shown at the low end of the projected ₹109-119L Cr)",
      points: [
        { label: "FY21", value: 13.6 },
        { label: "FY26", value: 49.7 },
        { label: "FY31P", value: 109, projected: true },
      ],
    },
    snapshot: [
      { label: "Gateway and aggregator payment value, FY21-26", value: "~29% CAGR (Redseer)", tone: "pos" },
      { label: "Projected growth, FY26-31", value: "17-19% CAGR to ₹109-119L Cr", tone: "pos" },
      { label: "Merchants in India, FY26", value: "9.0-9.1 crore; ~78% digitally enabled" },
      { label: "Merchants selling online", value: "30-40 lakh in FY26; 60-80 lakh by FY31 (projected)", tone: "pos" },
      { label: "Online retail, travel and food delivery, FY26", value: "~₹11.9L Cr, from ~₹3.5L Cr in FY21" },
      { label: "Razorpay's rank by online payment value, FY26", value: "No. 1 gateway and aggregator (Redseer)", tone: "pos" },
    ],
  },

  financials: {
    source: "Restated consolidated financial information, UDRHP-I (2 Dec 2026); EBITDA is before exceptional items, as in the company's KPIs",
    years: [
      { label: "FY24", revenue: 2296.19, ebitda: -468.38, pat: -1140.97 },
      { label: "FY25", revenue: 3763.73, ebitda: -286.56, pat: -1225.25 },
      { label: "FY26", revenue: 4400.73, ebitda: -284.41, pat: -391.94 },
      { label: "H1 FY27", revenue: 2407.97, ebitda: -105.51, pat: -169.91, partial: true },
    ],
    note: "After exceptional items, EBITDA was a loss of ₹1,131 Cr in FY24 and ₹1,163 Cr in FY25, which is why the net loss was so much larger in those years; the abridged document does not describe the items (Inc42 linked FY25's to ESOP costs and one-time restructuring and tax costs of moving the parent company to India). Revenue growth slowed from 64% in FY25 to 17% in FY26, while gross profit grew 23% in FY26 and 27% in H1 FY27.",
  },

  kpi: {
    title: "Payments processed on the platform (total payment value)",
    unit: "₹ lakh Cr",
    source: "UDRHP-I KPIs (H1 FY27: ₹8.79L Cr, +16% YoY)",
    points: [
      { label: "FY24", value: 12.24 },
      { label: "FY25", value: 14.63 },
      { label: "FY26", value: 16.17 },
    ],
  },
  ratios: [
    { label: "Gross profit", value: "₹1,533 Cr FY26 · ₹923 Cr H1 FY27" },
    { label: "India B2B EBITDA before exceptional items", value: "+₹38.9 Cr H1 FY27 · -₹56.7 Cr FY26", tone: "pos" },
    { label: "Employee cost as % of gross profit", value: "52.3% H1 FY27 · 61.3% FY26 · 90.6% FY24", tone: "pos" },
    { label: "Free cash used", value: "₹429 Cr FY26 · ₹289 Cr H1 FY27", tone: "neg" },
    { label: "Net worth", value: "₹2,693 Cr at Sep 2026 (₹4,337 Cr at Mar 2024)", tone: "neg" },
    { label: "Borrowings", value: "Nil", tone: "pos" },
    { label: "Return on net worth, FY26", value: "-13.97%", tone: "neg" },
    { label: "Loss per share, FY26", value: "₹0.83 (₹2 face value)" },
  ],

  useOfProceeds: [
    { label: "Cloud infrastructure for the company and subsidiaries", valueCr: 530 },
    { label: "AI tooling subscriptions and other technology tools", valueCr: 440 },
    { label: "Salaries for international and cross-border teams", valueCr: 375 },
    { label: "Brand building and business promotion", valueCr: 350 },
  ],
  proceedsNote:
    "₹1,695 Cr of the fresh issue is earmarked for the four uses above; the balance goes to acquisitions not yet identified, other strategic initiatives and general corporate purposes, together capped at 35% of the gross fresh proceeds, with the amount fixed once the price is set. The company may place up to ₹540 Cr of shares before the issue, which would reduce the fresh issue by that amount. It receives nothing from the offer for sale. The uses rest on management estimates and have not been appraised by a bank or agency.",
  shareholding: [
    { holder: "Harshil Mathur (promoter, CEO)", pct: 13.17 },
    { holder: "Shashank Kumar (promoter, MD)", pct: 10.15 },
    { holder: "Shashank Kumar Trust (promoter group)", pct: 3.02 },
    { holder: "Internet Fund III (Tiger Global)", pct: 20.81 },
    { holder: "Peak XV Partners (two funds)", pct: 10.16 },
    { holder: "Viggo Investment", pct: 6.6 },
    { holder: "Ribbit Capital V", pct: 5.89 },
    { holder: "Matrix Partners India II", pct: 3.95 },
    { holder: "Y Combinator (two funds)", pct: 3.59 },
    { holder: "Sequoia Capital Global Growth Fund III", pct: 2.58 },
    { holder: "Apoletto", pct: 1.06 },
    { holder: "Other shareholders (other investors, employees)", pct: 19.02 },
  ],
  sellers: [
    { name: "Internet Fund III (Tiger Global)", detail: "Up to 11.45 crore shares of its 91.63 crore; average cost ₹4.68 a share" },
    { name: "Ribbit Capital V", detail: "Up to 6.48 crore shares of its 25.91 crore; average cost ₹9.60" },
    { name: "Matrix Partners India II", detail: "Up to 4.34 crore shares of its 17.37 crore; average cost ₹1.79" },
    { name: "Viggo Investment", detail: "Up to 1.82 crore shares of its 29.05 crore; average cost ₹41.04" },
    { name: "Alkeon Innovation II (two funds) and Lightspeed Opportunity Fund II", detail: "Up to 1.43 crore and 84.2 lakh shares; average cost ₹130.18 and ₹113.51, the highest among the top sellers" },
    { name: "Harshil Mathur and Shashank Kumar (promoters)", detail: "Up to 60 lakh shares each; average cost ₹0.38 and ₹0.49. Mastercard and many individual shareholders also sell" },
  ],

  // Pine Labs and Adyen are the listed competitors the UDRHP-I abridged document names. Adyen is
  // listed in Amsterdam only, so it carries no figures here (none were sourced).
  peers: [
    { name: "Pine Labs", ticker: "PINELABS", note: "Named in the UDRHP-I as a listed competitor: merchant payments, in-store devices and online payment gateway" },
    { name: "One 97 Communications (Paytm)", ticker: "PAYTM", note: "Listed Indian payments company with a payment gateway and merchant devices; not named in the abridged document" },
    { name: "Adyen N.V. (Amsterdam)", mcapCr: null, revenueCr: null, pe: null, note: "Named in the UDRHP-I as a listed competitor: a global payment processor for large online merchants" },
  ],
  valuationNote:
    "There is no price band yet. At the ~US$5bn (about ₹47,000 Cr) reported by Inc42, which is not a company figure, Razorpay would be valued at roughly 10.7x FY26 revenue of ₹4,401 Cr and about 31x FY26 gross profit of ₹1,533 Cr; it has no earnings to value. Compare that with the listed payment companies in the peer table.",

  strengths: [
    {
      title: "Largest in online payment acceptance",
      body: "India's largest payment gateway and aggregator by online payment value in FY26 per Redseer, with 22.7 lakh merchants signed up since inception and steady retention, as the UDRHP-I argues.",
    },
    {
      title: "A spread-out merchant base",
      body: "Merchants run from startups to large enterprises across e-retail, travel, consumer technology, lending, insurance, utilities and government; no customer exceeds 10% of revenue.",
    },
    {
      title: "Many products sold to the same merchant",
      body: "Gateway, payouts, in-store devices, prepaid instruments and loyalty tools on one platform, which the company says raises revenue per account and its share of each merchant's payments.",
    },
    {
      title: "Costs growing slower than gross profit",
      body: "Employee cost fell from 90.6% of gross profit in FY24 to 52.3% in H1 FY27, the business needs little capital (₹48 Cr of net capital spending in FY26) and it has no borrowings.",
    },
  ],
  risks: [
    {
      risk: "It has made net losses and used cash in every period shown: a ₹392 Cr loss in FY26 and ₹170 Cr in H1 FY27, with net worth down from ₹4,337 Cr at Mar 2024 to ₹2,693 Cr at Sep 2026",
      mitigant: "Losses have narrowed each period, the India B2B segment was EBITDA positive before exceptional items in H1 FY27, and there are no borrowings",
      severity: "high",
    },
    {
      risk: "The Reserve Bank of India and its technology arm ReBIT regulate, inspect and can restrict its payment businesses; any adverse observation or notice could affect operations",
      mitigant: "The abridged document lists no statutory or regulatory action outstanding against the company or its subsidiaries",
      severity: "high",
    },
    {
      risk: "It depends on acquirer banks and payment networks, and if their processing charges rise and cannot be passed on to merchants, margins fall",
      mitigant: "Gross profit rose faster than revenue in FY26 and H1 FY27, and the company cites long-standing partnerships with banks and networks as a strength",
      severity: "medium",
    },
    {
      risk: "Most subsidiaries are loss-making and may need funding: International Payments and Consumer together lost ₹144 Cr at the EBITDA level before exceptional items in H1 FY27",
      mitigant: "The two segments are under 4% of revenue, and ₹375 Cr of the fresh issue is set aside for international and cross-border teams",
      severity: "medium",
    },
    {
      risk: "A platform outage or a data or cybersecurity breach would interrupt payments and hurt its reputation; the balance sheet also carries significant goodwill and intangibles that could be impaired",
      mitigant: "Business Today reports the company citing 99.98% uptime; ₹530 Cr of the fresh issue goes to cloud infrastructure",
      severity: "medium",
    },
  ],

  outlook: {
    bull: "The India business keeps widening its operating profit, international payment value keeps growing at the pace of H1 FY27, group losses close, and the issue is priced near the top of what has been reported.",
    base: "The issue launches in early 2027 once a price band is set; India B2B stays modestly profitable at the operating level while international and consumer losses keep the group near break-even but still negative.",
    bear: "Revenue growth stays near 10%, the new businesses keep losing money, a regulatory or bank-charge change squeezes gross profit, and the issue is delayed or priced below the reported valuation.",
  },
  sources: [
    { title: "Razorpay Software Limited - draft abridged prospectus of the UDRHP-I (2 Dec 2026)", source: "SEBI", url: "https://www.sebi.gov.in/sebi_data/commondocs/dec-2026/Razorpay%20Software%20Limited-p_p.pdf", year: "2026" },
    { title: "Razorpay Files UDRHP-I For ₹2,700 Cr IPO; Tiger Global To Sell 11.45 Cr Shares", source: "Inc42", url: "https://inc42.com/buzz/razorpay-files-udrhp-i-for-%E2%82%B92700-cr-ipo-tiger-global-to-sell-11-45-cr-shares/", year: "2026" },
    { title: "Razorpay Gets SEBI Nod For ₹6,000 Cr IPO", source: "Inc42", url: "https://inc42.com/buzz/razorpay-gets-sebi-nod-for-%E2%82%B96000-cr-ipo/", year: "2026" },
    { title: "Razorpay IPO: updated DRHP filed with SEBI, fresh issue and OFS details", source: "Business Today", url: "https://www.businesstoday.in/markets/ipo-corner/story/razorpay-ipo-updated-drhp-sebi-fresh-issue-ofs-570936-2026-12-03", year: "2026" },
    { title: "IPO filings this week (5 Dec 2026)", source: "IPO Guru", url: "https://www.ipoguru.in/news/ipo-filings-week-5-december-2026", year: "2026" },
  ],
};
