import type { SectorReport } from "./types";

export const itservices: SectorReport = {
  slug: "itservices",
  title: "India IT Services & GCCs",
  subtitle: "Who earns from the technology work India sells to the world - from the large services firms and specialists to the GCCs, staffing, offices and training around them",
  asOf: "Dec 2026",

  stance: {
    label: "Slow growth, shifting work",
    tone: "neutral",
    line: "The large services firms are growing at low single digits as clients ask to share AI savings, and the market expects that to last two to three years; GCCs, engineering R&D and healthcare operations keep growing - and pull offices, staffing and skilling with them.",
  },
  keyStats: [
    { label: "India tech industry revenue, FY26E", value: "$315 bn", sub: "up 6.1%; exports $246 bn (Nasscom, Feb 2026)" },
    { label: "Global capability centres, FY26", value: "2,117", sub: "2.36 mn people, $98.4 bn revenue (Nasscom-Zinnov, May 2026)" },
    { label: "Net hiring, top five firms, Jul-Sep 2026", value: "13,918", sub: "more than double the previous quarter; Wipro shed 6,716 (company filings via Free Press Journal)" },
    { label: "Infosys FY27 growth guidance", value: "1-2%", sub: "constant currency, cut from 1.5-3% in Oct 2026" },
  ],
  thesis: [
    {
      title: "The large firms win deals but sell less work per deal",
      body: "TCS booked $9.6 bn and Infosys $5.2 bn of new contracts in Jul-Sep 2026, yet TCS grew 0.5% in the quarter, Infosys cut its FY27 guidance to 1-2% and Wipro guided to between -1.5% and +0.5% for Oct-Dec. Clients sign cost-cutting deals and ask for AI savings to be passed on, so revenue lags bookings.",
    },
    {
      title: "Growth has moved to GCCs, engineering and healthcare operations",
      body: "India's GCCs grew from $64.6 bn of revenue in FY24 to $98.4 bn in FY26, and Nasscom calls GCCs and engineering R&D ($63 bn) the industry's growth engines. US healthcare administration is the fastest-growing operations niche, led by newly listed Sagility and IKS.",
    },
    {
      title: "Talent and workspace follow the hiring",
      body: "Net hiring was only 2.3% in FY26 and the top five added just 13,918 people in Jul-Sep 2026, mostly freshers, while GCCs keep expanding. Flexible-office operators, staffing firms and Naukri earn from where people are hired, not from which company bills them.",
    },
  ],

  developments: [
    {
      date: "17 Dec 2026",
      title: "Accenture grows 5% and keeps its 3-6% guidance",
      body: "Accenture's revenue for Sep-Nov 2026 rose 5% in local currency to $19.44 bn and new bookings 4% to $21.45 bn; consulting bookings rose 9% while managed services bookings fell 4%. It kept FY27 growth guidance at 3-6% in local currency, but its $17.85-18.5 bn revenue range for Dec-Feb was below analysts' estimates (company results via Upstox, 18 Dec; Stock Analysis, 17 Dec).",
      impact: "neutral",
      tag: "Demand",
    },
    {
      date: "Nov 2026",
      title: "IT shares lag a rising market",
      body: "The Nifty IT index fell about 4-6% in November, giving back part of October's rally, even as foreign investors bought a record $14.3 bn of Indian shares in the month (Business Standard; Reuters). Market commentary expects low single-digit growth for the large firms for two to three years as AI resets contract prices (Kotak Neo, 17 Nov).",
      impact: "neg",
      tag: "Markets",
    },
    {
      date: "Oct 2026",
      title: "Weak quarter at the large firms; guidance cut",
      body: "TCS grew 0.5% quarter on quarter in constant currency in Jul-Sep 2026 but booked $9.6 bn of deals and put annualised AI revenue above $3.1 bn. Infosys cut FY27 growth guidance to 1-2% with $5.2 bn of large deals; HCLTech's bookings rose 27% to about $3.3 bn; Wipro guided to -1.5% to +0.5% for Oct-Dec, while Tech Mahindra grew 2% in dollars on an Orange contract.",
      impact: "neg",
      tag: "Results",
    },
    {
      date: "Oct 2026",
      title: "Top five firms add 13,918 people",
      body: "TCS, Infosys, HCLTech, Wipro and Tech Mahindra together added 13,918 employees in Jul-Sep 2026, more than double the previous quarter; HCLTech added 6,450 and Wipro shed 6,716. Freshers made up roughly 60-65% of net additions (Free Press Journal; Angel One).",
      impact: "neutral",
      tag: "Jobs",
    },
    {
      date: "Sep 2026",
      title: "Accenture guides 3-6% growth for FY27",
      body: "Accenture, the global bellwether, reported record FY26 bookings of $84.5 bn and guided to 3-6% local-currency growth for its year to Aug 2027, but said pricing was lower in many areas in Jun-Aug 2026 and hiring will slow.",
      impact: "neutral",
      tag: "Demand",
    },
    {
      date: "Jul 2026",
      title: "$100,000 H-1B fee stays blocked",
      body: "A federal judge in Boston struck down the fee on new H-1B petitions on 8 Jun 2026, and the appeals court refused to pause that ruling on 24 Jul; the government's appeal is pending and a separate challenge is before the D.C. Circuit. A wage-weighted H-1B lottery, favouring higher-paid roles, applies from the FY2027 cap season.",
      impact: "pos",
      tag: "Visas",
    },
  ],

  overview: {
    headline: "IT services is close to half of India's $315 bn tech industry; engineering R&D and BPM are the next largest (FY26E)",
    narrative: [
      "India's tech industry earns about $315 bn a year (FY26 estimate), most of it exported: services firms build and run software for global clients, engineering firms design products for carmakers and aircraft makers, operations firms run back offices and US healthcare billing, and a small product industry sells its own software.",
      "Around them, more than 2,100 global companies run their own capability centres in India, competing with the services firms for work and people - and buying offices, staffing and training from the same suppliers.",
      "Growth has slowed to low single digits at the largest firms as clients push for AI savings - Infosys guides 1-2% for FY27 and Wipro expects a flat-to-lower Oct-Dec quarter - while GCCs, engineering R&D and healthcare operations keep growing. The question is who earns from the work that AI creates and from where hiring still happens.",
    ],
    chart: {
      title: "India tech industry revenue by segment, FY26 estimate",
      unit: "$ bn",
      source: "Nasscom Annual Strategic Review 2026 (24 Feb 2026)",
      kind: "categories",
      points: [
        { label: "IT services", value: 149 },
        { label: "Engineering R&D", value: 63 },
        { label: "BPM", value: 59 },
        { label: "Software products", value: 23 },
        { label: "Hardware", value: 21 },
      ],
    },
    snapshot: [
      { label: "Net headcount growth, FY26 (Nasscom)", value: "about 2.3%", tone: "neg" },
      { label: "Net hiring, top five firms, Jul-Sep 2026", value: "13,918", tone: "neutral" },
      { label: "TCS deal bookings, Jul-Sep 2026", value: "$9.6 bn", tone: "pos" },
      { label: "Wipro guidance, Oct-Dec 2026 (quarter on quarter)", value: "-1.5% to +0.5%", tone: "neg" },
      { label: "Accenture FY27 growth guidance (local currency)", value: "3-6%", tone: "neutral" },
      { label: "GCC revenue, FY24 to FY26 (Nasscom-Zinnov)", value: "$64.6 bn to $98.4 bn", tone: "pos" },
    ],
  },

  valueChain: [
    { stage: "Services firms", zoneIds: ["tier1", "midtier"], margin: "Billing over Indian delivery cost; scale and offshore mix set margins", moat: "medium", note: "Client relationships and scale win the big deals; AI is cutting the work each deal needs." },
    { stage: "Specialist services", zoneIds: ["data_ai", "infra_services"], margin: "Higher pricing for AI skills; thin margins on hardware-heavy infrastructure", moat: "medium", note: "AI specialists gain from deployment work; infrastructure follows data-centre building." },
    { stage: "Engineering & products", zoneIds: ["erd", "saas_products"], margin: "Highest revenue per employee; licences and subscriptions recur", moat: "high", note: "Domain knowledge and owned software are hard to copy, but tied to clients' R&D and banks' budgets." },
    { stage: "Operations", zoneIds: ["bpm", "healthcare_ops"], margin: "Per-seat or per-transaction pricing; outcome pricing earns more", moat: "medium", note: "Healthcare billing is sticky and growing; seat-based customer service is most exposed to AI." },
    { stage: "GCCs", zoneIds: ["gccs"], margin: "Cost centres; value shows up in parents and suppliers", moat: "low", note: "Mostly unlisted; the demand signal for offices, staffing and training." },
    { stage: "Talent & workspace", zoneIds: ["staffing", "flex_workspace", "skilling"], margin: "Thin staffing spreads; seat rents over lease costs; portal subscriptions", moat: "low", note: "Earns from hiring wherever it happens; first to feel a hiring freeze." },
  ],

  drivers: [
    { title: "AI deployment", metric: "$10-12 bn AI revenue (FY26E)", body: "Nasscom's first AI revenue estimate; TCS put annualised AI revenue above $3.1 bn and Infosys at 10.5% of revenue (Jul-Sep 2026). AI creates deployment work but cuts effort in older contracts." },
    { title: "GCC expansion", metric: "$98.4 bn GCC revenue (FY26)", body: "2,117 GCCs employ about 2.36 million people (Nasscom-Zinnov). Each new centre needs offices, hiring and training, and competes with services firms for work." },
    { title: "Cost-cutting deals", metric: "$5.2 bn Infosys large deals (Jul-Sep 2026)", body: "Clients consolidate vendors and sign long cost-takeout contracts, including mega deals above $1-2 bn - strong bookings even while revenue growth is slow." },
    { title: "Engineering R&D", metric: "$63 bn ER&D revenue (FY26E)", body: "Software-defined vehicles, aircraft programmes and device redesign move engineering to India through ER&D vendors and engineering GCCs." },
  ],
  mix: {
    title: "India tech industry revenue by market, FY26 estimate",
    source: "Nasscom Annual Strategic Review 2026: $246 bn exports of $315 bn total; domestic is the difference",
    slices: [
      { label: "Exports", value: 78.1 },
      { label: "Domestic", value: 21.9 },
    ],
  },

  pestle: {
    political: [
      { point: "US visa policy is the swing factor: the $100,000 H-1B fee is blocked by a Jun 2026 ruling but under appeal, and a proposed 25% US tax on outsourcing payments (HIRE Act) has not advanced.", impact: "neg" },
      { point: "Several states (Karnataka, Gujarat and others) court GCCs with dedicated policies and incentives.", impact: "pos" },
    ],
    economic: [
      { point: "US and European client budgets set demand; discretionary projects are the first cut in a slowdown.", impact: "neg" },
      { point: "A weaker rupee raises rupee revenue and margins on dollar contracts.", impact: "pos" },
    ],
    social: [
      { point: "Net hiring slowed to about 2.3% in FY26; the top five added only 13,918 people in Jul-Sep 2026, mostly freshers.", impact: "neg" },
      { point: "More than 2 million professionals trained in AI in FY26 (Nasscom), widening India's AI talent pool.", impact: "pos" },
    ],
    technological: [
      { point: "AI deployment, data and cloud work is the industry's new growth area ($10-12 bn in FY26).", impact: "pos" },
      { point: "AI coding, testing and agent tools cut the effort - and revenue - in maintenance and BPM contracts.", impact: "neg" },
    ],
    legal: [
      { point: "A wage-weighted H-1B lottery (from the FY2027 cap season) favours higher-paid roles, raising the cost of sending junior staff onsite.", impact: "neg" },
      { point: "India's data-protection rules and client data laws abroad raise compliance work and costs.", impact: "neutral" },
    ],
    environmental: [
      { point: "AI data centres need large power and water (TCS plans up to 1 GW in Hyderabad).", impact: "neutral" },
      { point: "Global clients ask vendors for emissions data and targets in large contracts.", impact: "neutral" },
    ],
  },

  beneficiaries: [
    { key: "tcs", tier: "core", why: "Largest firm with the biggest deal bookings and AI revenue, plus an AI data-centre business." },
    { key: "infy", tier: "core", why: "Strong large-deal wins and rising AI share, though FY27 guidance is low." },
    { key: "hcltech", tier: "core", why: "Bookings up 27% on the year; software products and infrastructure add resilience." },
    { key: "persistent", tier: "direct", why: "Product-engineering specialist that has outgrown the large firms." },
    { key: "coforge", tier: "direct", why: "Insurance and travel specialist scaling up through the Encora purchase." },
    { key: "iks", tier: "direct", why: "High-margin US physician revenue-cycle work, a growing operations niche." },
    { key: "kpit", tier: "direct", why: "Vehicle-software leader in engineering R&D." },
    { key: "fractal", tier: "indirect", why: "Largest listed AI and analytics specialist; gains from deployment work." },
    { key: "smartworks", tier: "indirect", why: "Managed campuses for GCC teams; earns from GCC hiring." },
    { key: "infoEdge", tier: "indirect", why: "Naukri listings rise and fall with tech hiring." },
  ],

  companyNews: [
    { key: "tcs", date: "Oct 2026", development: "Jul-Sep 2026: 0.5% constant-currency growth on the quarter, $9.6 bn of deals, annualised AI revenue above $3.1 bn; added 4,258 people.", impact: "Shows the pattern of the industry: strong bookings and AI work, slow revenue growth.", tone: "neutral" },
    { key: "infy", date: "Oct 2026", development: "Cut FY27 constant-currency growth guidance to 1-2% from 1.5-3%, kept 20-22% margin guidance; large deals of $5.2 bn including a mega deal above $2 bn; added 4,480 people.", impact: "Sets low expectations for the large firms into FY28.", tone: "neg" },
    { key: "hcltech", date: "Oct 2026", development: "Jul-Sep 2026 revenue up 11.5% on the year; new bookings about $3.3 bn, up 27%; added 6,450 people, the most among the top five.", impact: "Grew faster than TCS and Infosys this quarter.", tone: "pos" },
    { key: "wipro", date: "Oct 2026", development: "Guided Oct-Dec 2026 IT services revenue at -1.5% to +0.5% quarter on quarter in constant currency; large-deal bookings fell to about $2.6 bn and headcount fell by 6,716 (15 Oct).", impact: "The weakest outlook among the large firms; furloughs and slow discretionary spending weigh.", tone: "neg" },
    { key: "techm", date: "Oct 2026", development: "Jul-Sep 2026 revenue grew 2% on the quarter in dollars, helped by a large contract with France's Orange; added 5,446 people.", impact: "A turnaround story on margins and telecom deals while the leaders slow.", tone: "pos" },
    { key: "coforge", date: "Apr 2026", development: "Closed the purchase of Encora (a deal of about $2.35 bn), issuing about 9.4 crore shares to the sellers and taking a $550 mn loan; Encora consolidated from 1 May 2026.", impact: "Makes Coforge one of the largest mid-tier firms, with acquired and organic growth now mixed.", tone: "neutral" },
  ],

  risks: [
    { risk: "AI cuts billable effort faster than it creates new work, lowering revenue per contract", mitigant: "Firms are building AI platforms, outcome pricing and deployment practices; AI revenue already $10-12 bn", severity: "high" },
    { risk: "US visa costs or a tax on outsourcing raise delivery costs", mitigant: "H-1B fee blocked since Jun 2026 (under appeal); the HIRE Act has not advanced; most work is already offshore", severity: "medium" },
    { risk: "US and European clients freeze discretionary spending", mitigant: "Cost-cutting deals and run-and-maintain work continue; a weaker rupee cushions margins", severity: "medium" },
    { risk: "GCCs take work and people in-house from services firms", mitigant: "Services firms win set-up and specialist work for new GCCs", severity: "medium" },
  ],
  outlook: {
    bull: "AI deployment work grows faster than it cannibalises older contracts, record bookings turn into revenue in FY28, the H-1B fee stays struck down and GCC hiring keeps filling offices.",
    base: "The large firms grow at low single digits for two to three years with steady margins, mid-tier specialists and healthcare operations grow faster, and GCCs keep expanding - offices and staffing follow GCC hiring.",
    bear: "AI price cuts deepen, US clients cut budgets and the visa fee returns on appeal or an outsourcing tax passes - revenue falls at smaller firms and BPM, hiring freezes hit staffing, offices and training.",
  },
  reading: [
    { title: "Nasscom Annual Strategic Review 2026 press release", source: "Nasscom", url: "https://nasscom.in/sites/default/files/media_pdf/Nasscom%20SR%20Press%20release.pdf", year: "2026" },
    { title: "India's GCC story hits its 2030 target four years early", source: "Business Today (Nasscom-Zinnov GCC Landscape FY26)", url: "https://www.businesstoday.in/technology/news/story/the-big-boom-how-indias-gcc-story-hits-2030-target-4-years-early-530265-2026-05-07", year: "2026" },
    { title: "Indian IT could face low single-digit growth for 2-3 years as AI pricing resets contracts", source: "Kotak Neo", url: "https://www.kotakneo.com/news/sectors/indian-it-companies-could-face-low-single-digit-growth-for-2-3-years-due-to-ai-led-pricing-pressure/", year: "2026" },
    { title: "Infosys Q2 revenue edges up but trims full-year outlook", source: "Staffing Industry Analysts", url: "https://www.staffingindustry.com/news/global-daily-news/infosys-q2-revenue-edges-up-but-trims-full-year-revenue-outlook", year: "2026" },
    { title: "Indian IT giants add 14,000 employees in Q2", source: "Free Press Journal", url: "https://www.freepressjournal.in/business/indian-it-giants-add-14000-employees-in-q2", year: "2026" },
    { title: "CIOs get temporary relief as US court blocks $100,000 H-1B fee", source: "CIO", url: "https://www.cio.com/article/4182847/cios-get-temporary-relief-as-us-court-blocks-100000-h-1b-fee.html", year: "2026" },
  ],
};
