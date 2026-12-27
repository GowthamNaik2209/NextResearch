import type { SectorReport } from "./types";

export const datacenter: SectorReport = {
  slug: "datacenter",
  title: "India Data Centres & AI Infrastructure",
  subtitle: "From colocation for Indian enterprises to gigawatt AI campuses",
  asOf: "Dec 2026",

  stance: {
    label: "Structural tailwind",
    tone: "pos",
    line: "Vacancy is at a record low and the pipeline is shifting to 100 MW+ campuses; electrical, cooling and backup suppliers book orders well before any AI revenue shows up, while higher rates make operators' long paybacks costlier.",
  },
  keyStats: [
    { label: "Installed IT capacity, H1 2026", value: "~1.6-1.8 GW", sub: "JLL, Cushman, CBRE, Savills (H1 2026); CBRE sees ~2 GW by end-2026" },
    { label: "Projected capacity, 2029", value: "~6 GW", sub: "JLL; CBRE sees 3 GW+ by 2028" },
    { label: "Vacancy, H1 2026", value: "2.8%", sub: "record low (JLL, Sep 2026)" },
    { label: "100 MW+ projects in pipeline", value: "27", sub: "up from 15 in 2025 (Knight Frank, Q3 2026)" },
  ],
  thesis: [
    {
      title: "Data is generated here, stored elsewhere",
      body: "India produces ~20% of the world's data but hosts only ~3% of global data-centre capacity. Localisation rules, cheap mobile data and AI close that gap.",
    },
    {
      title: "Hyperscalers have committed real money",
      body: "Google, Microsoft and Amazon have together pledged over $65 bn for India cloud and AI through 2030; JLL counts $50 bn+ of foreign commitments tied to the cloud tax holiday, alongside gigawatt campuses from Reliance, Adani, TCS, AirTrunk and Airtel.",
    },
    {
      title: "Picks-and-shovels earn first",
      body: "JLL puts the capital needed for 6 GW by 2029 at ~$110 bn, of which ~$18 bn is mechanical and electrical gear - transformers, switchgear, gensets, UPS, cooling and cables made by listed Indian firms. Most of the rest is imported IT equipment.",
    },
  ],

  developments: [
    {
      date: "9 Dec 2026",
      title: "Record equity raised, almost all by operators",
      body: "Tracxn counted US$1.6 bn of equity raised by Indian data-centre infrastructure companies in Jan-Nov 2026, about 60 times the 2025 total, led by a US$1 bn round for Airtel's Nxtra in March. Nxtra, CtrlS, Sify Infinit Spaces and Yotta took 97% of the equity raised since 2021; equipment suppliers raised very little (Dataquest, 12 Dec; Telangana Today, 9 Dec).",
      impact: "pos",
      tag: "Funding",
    },
    {
      date: "7 Dec 2026",
      title: "Adani plans 1.5 GW in Telangana",
      body: "At the Invest Telangana Global Summit in Hyderabad, the Adani Group said it would invest about ₹1L Cr (US$10.8 bn) over five years in data centres in the state through AdaniConneX, targeting 1.5 GW run on renewable power. No site-wise schedule was given (Khaleej Times, 8 Dec; Free Press Journal).",
      impact: "pos",
      tag: "Investment",
    },
    {
      date: "29 Nov 2026",
      title: "Pipeline shifts to 100 MW+ campuses",
      body: "Knight Frank counts 80 data-centre projects in the pipeline across seven cities in Q3 2026; those above 100 MW rose to 27 from 15 in 2025. Mumbai has 34 projects and Hyderabad 15, together over 60% of the pipeline (Business Today).",
      impact: "pos",
      tag: "Capacity",
    },
    {
      date: "Nov 2026",
      title: "New gigawatt and state campuses",
      body: "Blackstone-backed AirTrunk signed an MoU with Andhra Pradesh for 1.8 GW across two Anakapalli campuses (~₹1.03L Cr per Bloomberg; W.Media, 16 Nov). CtrlS signed for a ₹10,000 Cr, 150 MW campus in Patna, due 2029-30 (Deccan Chronicle, 20 Nov).",
      impact: "pos",
      tag: "Investment",
    },
    {
      date: "Sep 2026",
      title: "JLL: 6 GW by 2029, vacancy at a record low",
      body: "JLL counted 1.6 GW in Jun 2026, 101 MW absorbed in H1 (20% above the 3-year average) against 85 MW delivered, and 2.8% vacancy. Reaching ~6 GW by 2029 needs about $110 bn. CBRE puts H1 capacity at ~1.75 GW and expects ~2 GW by end-2026.",
      impact: "pos",
      tag: "Capacity",
    },
    {
      date: "5 Sep 2026",
      title: "TCS HyperVault plans a 1 GW Hyderabad campus",
      body: "TCS's data-centre arm and partners plan up to ₹70,000 Cr for a liquid-cooled AI campus of up to 1 GW on 264 acres, built in phases (exchange filing, via Inc42).",
      impact: "pos",
      tag: "Investment",
    },
  ],

  overview: {
    headline: "JLL expects India's data-centre capacity to rise from 1.6 GW in mid-2026 to ~6 GW by 2029",
    narrative: [
      "India's data-centre base was built for enterprise colocation, banking and telecom. Cloud adoption, UPI-scale digital services and video lifted it past ~1 GW by 2024, and AI is now pulling in larger, denser campuses.",
      "Policy is supportive: infrastructure status (2022), state data-centre policies with power and land incentives, the DPDP Rules (Nov 2025), IndiaAI GPU subsidies and the Budget 2026 tax holiday to 2047 for global cloud firms.",
      "Demand is ahead of supply - vacancy was 2.8% in mid-2026 (JLL). The binding constraints are reliable green power, grid connections, water for cooling and imported GPUs; the RBI's repo-rate rise to 6.00% (4 Dec 2026) also raises the cost of funding long-payback campuses.",
    ],
    chart: {
      title: "Installed data-centre IT capacity in India",
      unit: "MW",
      source: "JLL / CBRE / Colliers industry estimates for 2020-24; JLL for Jun 2026 (1.6 GW; CBRE ~1.75 GW, Savills ~1.8 GW) and the 2029 forecast (Sep 2026); Dec 26 = CBRE end-2026 expectation",
      points: [
        { label: "2020", value: 500 },
        { label: "2022", value: 750 },
        { label: "2024", value: 1050 },
        { label: "Jun 26", value: 1600 },
        { label: "Dec 26", value: 2000, projected: true },
        { label: "2029P", value: 6000, projected: true },
      ],
    },
    snapshot: [
      { label: "Growth implied by JLL's 2029 forecast", value: "~45% a year", tone: "pos" },
      { label: "Vacancy, H1 2026 (JLL)", value: "2.8%, record low", tone: "pos" },
      { label: "Rack density, AI halls", value: "30-100+ kW", tone: "neutral" },
      { label: "Power cost share of opex", value: "~40-60%", tone: "neg" },
      { label: "Typical PUE, new builds", value: "~1.4-1.5", tone: "neutral" },
      { label: "GPU import dependence", value: "~100%", tone: "neg" },
    ],
  },

  valueChain: [
    { stage: "Grid, transformers & switchgear", zoneIds: ["transformers"], margin: "12-20% EBITDA", moat: "high", note: "Long lead times and capacity shortages give pricing power to scaled makers." },
    { stage: "Backup power", zoneIds: ["power_backup"], margin: "15-20% EBITDA", moat: "medium", note: "Gensets, UPS and battery banks; uptime certification keeps vendor lists short." },
    { stage: "Cooling", zoneIds: ["cooling"], margin: "8-12% EBITDA", moat: "medium", note: "Shift from air to liquid cooling for AI racks favours technology partners." },
    { stage: "Cabling & fibre", zoneIds: ["cabling", "networking"], margin: "10-14% EBITDA", moat: "low", note: "Volume business; power cable demand rises with every MW, fibre with interconnects." },
    { stage: "Compute & distribution", zoneIds: ["compute"], margin: "Low single digit to ~15%", moat: "medium", note: "GPUs are imported; local value is server assembly, integration and distribution." },
    { stage: "Operators & landlords", zoneIds: ["operators"], margin: "40-50% EBITDA", moat: "high", note: "Land, power and hyperscaler contracts; capital-heavy with long paybacks." },
  ],

  drivers: [
    { title: "Cloud and AI workloads", metric: "$65 bn+ pledged", body: "Hyperscaler commitments to 2030 anchor multi-hundred-MW campuses in Mumbai, Chennai, Hyderabad and Vizag; 27 pipeline projects now exceed 100 MW (Knight Frank, Q3 2026)." },
    { title: "Data localisation", metric: "DPDP + RBI", body: "Payment-data rules and the DPDP Act push banks, fintechs and government data onshore." },
    { title: "Sovereign AI compute", metric: "30,000+ GPUs", body: "IndiaAI subsidised GPU capacity creates demand for high-density, liquid-cooled halls with Indian operators." },
    { title: "Data consumption", metric: "~25-30 GB/user/month", body: "Among the world's highest mobile data use drives content, OTT and edge capacity needs." },
  ],
  mix: {
    title: "Data-centre capacity by city, 2025 (approx.)",
    source: "JLL / CBRE India data-centre reports",
    slices: [
      { label: "Mumbai", value: 50 },
      { label: "Chennai", value: 20 },
      { label: "Delhi NCR", value: 10 },
      { label: "Hyderabad", value: 8 },
      { label: "Others", value: 12 },
    ],
  },

  pestle: {
    political: [
      { point: "Centre and states (Maharashtra, Tamil Nadu, Telangana, Andhra, UP, Bihar) compete with land, power and stamp-duty incentives.", impact: "pos" },
      { point: "US export controls on advanced AI chips can cap GPU allocations to India.", impact: "neg" },
    ],
    economic: [
      { point: "Lower land and labour costs than Singapore make India a regional hub candidate.", impact: "pos" },
      { point: "High capex per MW and long paybacks make operators sensitive to interest rates; the RBI raised the repo rate to 6.00% on 4 Dec 2026.", impact: "neg" },
    ],
    social: [
      { point: "800 mn+ internet users and UPI-scale digital services create domestic base-load demand.", impact: "pos" },
      { point: "Local opposition over water and power use is emerging around large campuses.", impact: "neg" },
    ],
    technological: [
      { point: "AI racks at 30-100+ kW move cooling to liquid and direct-to-chip, raising content per MW.", impact: "pos" },
      { point: "Rapid GPU generations shorten hardware life and raise obsolescence risk for compute owners.", impact: "neutral" },
    ],
    legal: [
      { point: "DPDP Act and sectoral localisation rules (RBI, SEBI, IRDAI) favour onshore hosting.", impact: "pos" },
      { point: "Cross-border data transfer rules can still change, affecting hyperscaler planning.", impact: "neutral" },
    ],
    environmental: [
      { point: "Open access and green tariffs let operators contract solar-wind round-the-clock power.", impact: "pos" },
      { point: "Grid is still coal-heavy and cooling is water-intensive in stressed cities like Chennai.", impact: "neg" },
    ],
  },

  beneficiaries: [
    { key: "bhartiairtel", tier: "core", why: "Owns Nxtra, among India's largest DC operators; partner on Google's Vizag hub." },
    { key: "netweb", tier: "core", why: "Indian-designed AI/HPC servers and GPU systems for sovereign and enterprise AI." },
    { key: "hitachiEnergy", tier: "direct", why: "Power transformers, HV switchgear and grid links for DC substations." },
    { key: "cgpower", tier: "direct", why: "Transformers and switchgear for DC electrical yards; expanding capacity." },
    { key: "cummins", tier: "direct", why: "Market leader in high-horsepower gensets used for DC backup." },
    { key: "abbIndia", tier: "direct", why: "UPS, LV/MV switchgear, drives and automation across DC power and cooling." },
    { key: "schneiderElec", tier: "direct", why: "Power distribution and electrical infrastructure for DC halls." },
    { key: "bluestar", tier: "indirect", why: "Precision air conditioning and chillers for data-centre halls." },
    { key: "kei", tier: "indirect", why: "HV and LV power cables; data centres a growing institutional segment." },
    { key: "sterliteTech", tier: "indirect", why: "Largest Indian optical fibre maker; DC interconnect and cabling solutions." },
  ],

  companyNews: [
    { key: "bhartiairtel", date: "Mar 2026", development: "Airtel's Nxtra raised US$1 bn of equity in March 2026, the largest part of the US$1.6 bn Indian data-centre firms raised in Jan-Nov 2026 (Tracxn, Dec 2026); it is also a partner on Google's $15 bn Visakhapatnam AI hub.", impact: "Gives an Indian operator the capital to build at hyperscale alongside a gigawatt hyperscaler project.", tone: "pos" },
    { key: "netweb", date: "2025", development: "Won large sovereign AI infrastructure orders and launched Blackwell-based servers made in India.", impact: "Shows local server assembly can capture part of the AI compute spend.", tone: "pos" },
    { key: "hitachiEnergy", date: "2024-26", development: "Executing a ~₹2,000 Cr capacity expansion in transformers and grid equipment.", impact: "Eases transformer lead times that gate new DC grid connections.", tone: "pos" },
    { key: "cummins", date: "2025-26", development: "Data-centre gensets remain a key driver of high-horsepower power-gen demand.", impact: "Backup power scales directly with MW added.", tone: "pos" },
    { key: "kei", date: "2025-26", development: "Commissioning a greenfield cable plant at Sanand to add HV and EHV capacity.", impact: "More domestic EHV cable supply for campus grid connections.", tone: "pos" },
    { key: "sterliteTech", date: "2025", development: "Demerged its global services arm to focus on optical networking and DC connectivity.", impact: "A cleaner listed play on fibre demand from data centres.", tone: "neutral" },
  ],

  risks: [
    { risk: "Power and grid-connection delays", mitigant: "Captive renewables, open access and state DC policies with dedicated substations", severity: "high" },
    { risk: "AI capex cycle slows globally", mitigant: "Localisation and enterprise cloud provide base-load demand", severity: "medium" },
    { risk: "GPU access limited by export controls", mitigant: "India's tier status and government-to-government AI deals", severity: "medium" },
    { risk: "Higher rates and a wave of 100 MW+ campuses strain funding and, later, rentals", mitigant: "Pre-leasing to hyperscalers; record-low vacancy today; foreign capital tied to the tax holiday", severity: "medium" },
  ],
  outlook: {
    bull: "Capacity beats JLL's ~6 GW by 2029 as India becomes a regional AI hub, the 2047 cloud tax holiday pulls in global workloads and liquid-cooled campuses multiply.",
    base: "Capacity reaches ~2 GW at end-2026, passes 3 GW by 2028 (CBRE) and ~5-6 GW by 2030 - a year behind JLL's ~6 GW by 2029 - with steady orders for transformers, gensets, cooling and cables.",
    bear: "Power constraints and a global AI pullback hold capacity near ~3-3.5 GW by 2030.",
  },
  reading: [
    { title: "Energy and AI", source: "International Energy Agency", url: "https://www.iea.org/reports/energy-and-ai", year: "2025" },
    { title: "IndiaAI Mission", source: "Ministry of Electronics & IT", url: "https://indiaai.gov.in/" },
    { title: "Ministry of Electronics & IT", source: "Government of India", url: "https://www.meity.gov.in/" },
    { title: "India data centers", source: "JLL", url: "https://www.jll.com/en-in/insights/market-dynamics/india-data-centers", year: "2026" },
    { title: "India Data Centre Market Monitor H1 2026", source: "CBRE", url: "https://www.cbre.com.au/insights/figures/india-data-centre-market-monitor-h1-2026", year: "2026" },
  ],
};
