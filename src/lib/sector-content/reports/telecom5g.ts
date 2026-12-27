import type { SectorReport } from "./types";

export const telecom5g: SectorReport = {
  slug: "telecom5g",
  title: "India 5G & Telecom Infrastructure",
  subtitle: "From a rollout sprint to a long densification and monetisation cycle",
  asOf: "Dec 2026",

  stance: {
    label: "Mixed: monetise > build",
    tone: "neutral",
    line: "ARPU still rises, but slowly without a headline tariff hike; value sits with the two leading operators and with towers, fibre and power that densification and Vi's capex restart keep pulling.",
  },
  keyStats: [
    { label: "5G subscriptions, end-2026", value: "~57 Cr", sub: "44% of mobile subs (Ericsson Mobility Report, Nov 2026)" },
    { label: "Mobile subscribers", value: "~130 Cr", sub: "TRAI, Sep 2026; Jio + Airtel hold ~77%" },
    { label: "Mobile ARPU, Q2 FY27", value: "₹271 / ₹219", sub: "Airtel / Jio, Sep quarter (company results)" },
    { label: "Data per smartphone", value: "~41 GB", sub: "per month, end-2026 (Ericsson); 77 GB by 2032" },
  ],
  thesis: [
    {
      title: "Coverage is done; densification and Vi's catch-up continue",
      body: "Jio and Airtel built nationwide 5G in ~2 years (FY23-25), with 5G in 773 of 776 districts and ~5 lakh+ 5G sites (DoT, 2026). Their spend now goes to capacity sites and fibre, while Vodafone Idea doubled quarterly capex in Q2 FY27 as bank funding came through.",
    },
    {
      title: "ARPU is rising slowly, without a big hike",
      body: "There has been no industry-wide headline tariff hike since Jul 2024. ARPU still grows through plan reshaping, postpaid and data upgrades - Airtel +5.9% and Jio +3.5% year on year in the Sep quarter - but a fresh hike remains the main lever for returns on 5G spend.",
    },
    {
      title: "Passive infra and fibre are the durable pools",
      body: "Towers, fibre backhaul and backup power scale with every site and tenancy, and a funded third operator adds tenancies. Equipment makers face lumpy orders and Nokia/Ericsson/Samsung competition.",
    },
  ],

  developments: [
    {
      date: "30 Nov 2026",
      title: "Ericsson: 5G nears half of India's mobile base",
      body: "India ends 2026 with ~570 million 5G subscriptions, 44% of the total, rising to 1.2 billion (85%) by 2032; over 65% use standalone 5G, and data per smartphone averages ~41 GB a month. India had 19 million+ fixed-wireless connections by Q3 2026 (Ericsson Mobility Report, via IBEF).",
      impact: "pos",
      tag: "Demand",
    },
    {
      date: "Oct-Nov 2026",
      title: "Sep-quarter results: steady ARPU, Vi spends again",
      body: "Airtel's mobile ARPU rose to ₹271 (from ₹256) and Jio's to ₹218.8 (from ₹211.4); Jio passed 300 million 5G users, carrying ~56% of its traffic. Vodafone Idea's ARPU rose to ~₹198 and its capex roughly doubled quarter on quarter, with over ₹13,200 Cr of equipment orders placed (company results).",
      impact: "pos",
      tag: "Results",
    },
    {
      date: "Oct 2026",
      title: "Jio Platforms lists",
      body: "Reliance's telecom and digital arm raised ₹30,213 Cr in a fresh issue priced at ₹1,119, mostly to repay debt; it was subscribed ~15.6x and listed on 28 Oct 2026 at ₹1,358. India's largest operator is now directly investable, not only through Reliance Industries.",
      impact: "pos",
      tag: "Capital markets",
    },
    {
      date: "Oct 2026",
      title: "Subscriber base: Jio and Airtel pull ahead",
      body: "TRAI counted ~130.6 Cr mobile subscribers at end-Oct 2026: Jio 39.3%, Airtel 38.0%, Vi 15.3%, BSNL 7.3%. Airtel added ~26.2 lakh mobile users in the month, Jio ~25.7 lakh, BSNL ~5 lakh and Vi ~3 lakh. 5G fixed wireless reached ~1.37 Cr homes (Jio ~96 lakh, Airtel ~41 lakh) (TRAI, released 1 Dec 2026).",
      impact: "neutral",
      tag: "Market share",
    },
    {
      date: "Apr 2026",
      title: "Vodafone Idea's AGR dues cut",
      body: "After the Cabinet froze Vi's AGR dues at ~₹87,695 Cr with a moratorium (Dec 2025), a DoT committee cut them by ₹23,649 Cr to ~₹64,046 Cr, payable in stages to FY41 (Business Today, 30 Apr 2026). Deferred spectrum dues remain large.",
      impact: "pos",
      tag: "Policy",
    },
    {
      date: "Feb 2026",
      title: "TRAI recommends the next spectrum auction",
      body: "TRAI proposed auctioning up to 11,790 MHz across existing and new bands at reserve prices worth at least ₹2.1L Cr - about 19% below its 2022 recommendations. DoT had not set an auction date as of early Dec 2026.",
      impact: "neutral",
      tag: "Spectrum",
    },
  ],

  overview: {
    narrative: [
      "India is the world's second-largest telecom market, with ~130 Cr mobile subscribers (TRAI, Sep 2026) and very cheap data. Jio and Airtel hold about three-quarters of the market; Vi and state-run BSNL trail.",
      "5G launched in Oct 2022 and now reaches 773 of 776 districts (DoT). By end-2026 about 44% of mobile subscriptions are 5G (Ericsson). Jio and Airtel's capex has tapered from its peak, while Vi is restarting spend with fresh bank funding.",
      "The next leg is densification, fibre-to-the-site, fixed wireless access and enterprise use cases, while the ₹12,195 Cr telecom PLI pushes equipment manufacturing onshore. Satellite broadband (Starlink, OneWeb, Jio) still awaits final spectrum pricing and security clearances.",
    ],
    chart: {
      title: "5G subscriptions in India",
      unit: "million",
      source: "Ericsson Mobility Report (Nov 2026 edition for 2026E and 2032P; earlier editions to 2025)",
      points: [
        { label: "2022", value: 10 },
        { label: "2023", value: 130 },
        { label: "2024", value: 290 },
        { label: "2025", value: 390 },
        { label: "2026E", value: 570, projected: true },
        { label: "2032P", value: 1200, projected: true },
      ],
    },
    snapshot: [
      { label: "Mobile ARPU, Airtel / Jio / Vi (Q2 FY27)", value: "₹271 / ₹219 / ~₹198", tone: "pos" },
      { label: "5G share of mobile subs, end-2026", value: "~44% (Ericsson)", tone: "pos" },
      { label: "Fibre-connected towers", value: "~40%", tone: "neg" },
      { label: "Telecom PLI outlay", value: "₹12,195 Cr", tone: "neutral" },
      { label: "BharatNet (amended) outlay", value: "₹1.39L Cr", tone: "pos" },
      { label: "Vi balance-sheet stress", value: "Easing, still high", tone: "neg" },
    ],
  },

  valueChain: [
    { stage: "Fibre & cable", zoneIds: ["fiber"], margin: "10-18% EBITDA", moat: "medium", note: "Cyclical; global fibre prices and BharatNet orders drive utilisation." },
    { stage: "Network equipment & components", zoneIds: ["ran", "antennas", "ems"], margin: "8-20% EBITDA", moat: "medium", note: "Global vendors dominate RAN; domestic players win on PLI and trusted-source rules." },
    { stage: "Towers & passive infra", zoneIds: ["towers"], margin: "~50% EBITDA", moat: "high", note: "Annuity-like rentals; tenancy additions drive incremental returns." },
    { stage: "Power systems", zoneIds: ["power"], margin: "10-15% EBITDA", moat: "medium", note: "Li-ion and solar hybrids replace diesel at sites; content rises with densification." },
    { stage: "EPC & installation", zoneIds: ["epc"], margin: "8-12% EBITDA", moat: "low", note: "Volume-driven and working-capital heavy; growth follows operator rollouts." },
    { stage: "Operators", zoneIds: ["operators"], margin: "~50% EBITDA (leaders)", moat: "high", note: "Spectrum and scale barriers; ARPU is the key profit lever." },
  ],

  drivers: [
    { title: "Data consumption", metric: "~41 GB/month", body: "Data per smartphone reaches ~41 GB a month at end-2026 and ~77 GB by 2032 (Ericsson); Airtel's per-user use rose ~36% in a year. Video, short-form content and early GenAI traffic force capacity additions." },
    { title: "ARPU repair", metric: "₹300 target", body: "Operators publicly target ~₹300 ARPU; Airtel is at ₹271 and Jio at ₹219 (Sep 2026). Each ₹10 rise adds thousands of crore to industry EBITDA, but without a headline hike gains run at ~3-6% a year." },
    { title: "Fixed wireless & home broadband", metric: "~1.4 Cr FWA homes", body: "Jio AirFiber and Airtel Xstream AirFiber use 5G for home broadband (TRAI, Oct 2026; Ericsson counts 19 million+), lifting network utilisation." },
    { title: "Domestic manufacturing push", metric: "₹12,195 Cr PLI", body: "Telecom PLI and trusted-source rules favour local makers of fibre, routers, RAN and CPE gear." },
  ],
  mix: {
    title: "Mobile subscriber share by operator, Sep 2026",
    source: "TRAI telecom subscription data, end-Sep 2026",
    slices: [
      { label: "Reliance Jio", value: 39.3 },
      { label: "Bharti Airtel", value: 38.0 },
      { label: "Vodafone Idea", value: 15.4 },
      { label: "BSNL / MTNL", value: 7.3 },
    ],
  },

  pestle: {
    political: [
      { point: "Strong state backing for indigenous telecom (BSNL 4G stack, Bharat 6G Vision, trusted-source rules).", impact: "pos" },
      { point: "Government is now Vi's largest shareholder, tying policy to the fate of the third operator.", impact: "neutral" },
    ],
    economic: [
      { point: "Steady ARPU gains and lower leader capex lift operator free cash flow; Vi's capex restart adds tower tenancies.", impact: "pos" },
      { point: "Vi still carries large spectrum and AGR dues, keeping receivable risk alive for towers and vendors.", impact: "neg" },
    ],
    social: [
      { point: "Young, video-heavy users drive some of the world's highest per-capita mobile data use.", impact: "pos" },
      { point: "Price-sensitive low-end users limit how fast tariffs can rise without SIM consolidation.", impact: "neg" },
    ],
    technological: [
      { point: "5G standalone, FWA and early 6G research open new revenue beyond voice and data packs.", impact: "pos" },
      { point: "Satellite broadband and Wi-Fi offload may cap rural tower demand over time.", impact: "neutral" },
    ],
    legal: [
      { point: "Telecommunications Act 2023 simplifies right-of-way and allows administrative satcom spectrum.", impact: "pos" },
      { point: "Satcom spectrum pricing and the next auction's terms are still pending with DoT, delaying decisions for operators and new entrants.", impact: "neg" },
    ],
    environmental: [
      { point: "Towers shifting from diesel to Li-ion and solar cut fuel cost and emissions.", impact: "pos" },
      { point: "Network power demand rises with densification, raising energy costs per site.", impact: "neg" },
    ],
  },

  beneficiaries: [
    { key: "reliance_jio", tier: "core", why: "Largest operator by subscribers, listed since 28 Oct 2026; gains most from tariff hikes and its in-house 5G stack." },
    { key: "bhartiairtel_op", tier: "core", why: "Highest ARPU among peers (₹271, Sep 2026); first in line to gain from tariff hikes and premium 5G and postpaid users." },
    { key: "industowers", tier: "core", why: "Largest tower company; earns rentals on every new 5G site and tenancy." },
    { key: "altiusinvit", tier: "core", why: "Second-largest tower portfolio after buying American Tower's India business." },
    { key: "hfcl_fiber", tier: "direct", why: "Optical fibre, cable and 5G transport gear; gains from fibreisation and BharatNet." },
    { key: "sterlitetech", tier: "direct", why: "Pure-play optical fibre and cable maker; volumes tied to fibre-to-site and FTTH." },
    { key: "tejasnetworks", tier: "direct", why: "Indigenous RAN and optical transport maker; key supplier to BSNL's 4G/5G stack." },
    { key: "pacedigitek", tier: "direct", why: "Tower EPC plus DC power and battery systems for telecom sites." },
    { key: "bondada", tier: "indirect", why: "Telecom site EPC and O&M contractor; growth follows operator rollouts." },
    { key: "skipper_telecom", tier: "indirect", why: "Tower and monopole fabrication for new and densified sites." },
  ],

  companyNews: [
    { key: "vodafoneidea", date: "12 Nov 2026", development: "Vi's Sep-quarter capex roughly doubled from Q1, with over ₹13,200 Cr of equipment orders placed; it has raised over ₹10,500 Cr of funding in H1 FY27 and expects ~10% organic ARPU growth over the next few quarters (results and call).", impact: "A funded third operator spends again, adding tenancies for towers and orders for fibre and radio vendors.", tone: "pos" },
    { key: "bhartiairtel_op", date: "Nov 2026", development: "Mobile ARPU rose to ₹271 in the Sep quarter (+5.9% YoY), with a record 12 lakh postpaid additions; management said its prepaid pricing changes had largely played out (results).", impact: "ARPU growth without a headline hike is slow; the next step-up needs an industry-wide tariff move.", tone: "neutral" },
    { key: "reliance_jio", date: "Oct 2026", development: "First results after listing: ARPU ₹218.8 (+3.5% YoY), 542 million subscribers, 300 million+ on 5G and 30 million+ fixed-broadband homes (company results).", impact: "The largest operator is now directly investable; its 5G and home-broadband scale anchor fibre and FWA demand.", tone: "pos" },
    { key: "industowers", date: "Oct 2026", development: "Sep-quarter results showed flat sequential revenue; management pointed to a strong order book for towers and tenancies without giving a run-rate (earnings call, 29 Oct).", impact: "Tower growth now hinges on Vi's rollout and densification rather than new 5G coverage.", tone: "neutral" },
    { key: "tejasnetworks", date: "FY26", development: "Revenue fell sharply as BSNL 4G equipment deliveries wound down after the Sep 2025 launch.", impact: "Shows how lumpy single-customer orders make domestic equipment earnings volatile.", tone: "neg" },
    { key: "altiusinvit", date: "Sep 2024", development: "Completed acquisition of American Tower's India tower business.", impact: "Consolidated passive infra into two large players with InvIT-style yields.", tone: "pos" },
  ],

  risks: [
    { risk: "Vodafone Idea fails to fund capex or dues", mitigant: "Government equity stake; AGR dues cut to ~₹64,046 Cr and spread to FY41; ₹10,500 Cr+ raised in H1 FY27", severity: "high" },
    { risk: "Operator capex keeps falling after 5G peak", mitigant: "Densification, fibreisation and FWA keep a base level of spend", severity: "medium" },
    { risk: "No headline tariff hike, leaving ARPU growth at low single digits", mitigant: "Plan reshaping, postpaid and data upgrades; two-player pricing discipline", severity: "medium" },
    { risk: "Satcom and Wi-Fi offload reduce rural tower need", mitigant: "Satellite capacity is costly and complements, not replaces, towers", severity: "low" },
  ],
  outlook: {
    bull: "An industry-wide tariff hike in 2027 lifts ARPU past ₹300 by FY28, FWA and enterprise 5G scale, and a funded Vi adds tenancies across towers and fibre.",
    base: "ARPU grows ~3-6% a year with an occasional hike, leader capex stays flat-to-lower while Vi catches up, and passive infra and fibre grow mid-to-high single digits through FY30.",
    bear: "Vi weakens further, tariff hikes stall, and equipment makers face an order drought after the 5G and BSNL peaks.",
  },
  reading: [
    { title: "Telecom subscription reports", source: "Telecom Regulatory Authority of India", url: "https://www.trai.gov.in/release-publication/reports/telecom-subscriptions-reports" },
    { title: "PLI scheme for telecom and networking products", source: "Department of Telecommunications", url: "https://dot.gov.in/pli-scheme-telecom-networking-products" },
    { title: "Bharat 6G Alliance", source: "Bharat 6G Alliance", url: "https://www.bharat6galliance.com/" },
    { title: "Telecommunications industry in India", source: "IBEF", url: "https://www.ibef.org/industry/telecommunications" },
    { title: "Ericsson Mobility Report", source: "Ericsson, Nov 2026", url: "https://www.ericsson.com/en/reports-and-papers/mobility-report", year: "2026" },
    { title: "Technology, Media and Telecom Predictions", source: "Deloitte Insights", url: "https://www2.deloitte.com/us/en/insights/industry/technology/technology-media-and-telecom-predictions.html" },
  ],
};
