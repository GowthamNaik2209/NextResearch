import type { SectorReport } from "./types";

export const ev4w: SectorReport = {
  slug: "ev4w",
  title: "India Electric Passenger Vehicles",
  subtitle: "From import-heavy assembly to a localised EV component stack",
  asOf: "Dec 2026",

  stance: {
    label: "Structural tailwind",
    tone: "pos",
    line: "Electric cars are now about 7% of registrations and nearly doubling a year; value goes first to the carmakers with scale and to suppliers localising cells, motors, magnets and power electronics.",
  },
  keyStats: [
    { label: "Electric car sales, Apr-Nov 2026", value: "~2.6 lakh", sub: "already above all of FY26 (~2.0 lakh); Vahan via Autocar Professional" },
    { label: "EV share of car registrations, Nov 2026", value: "~7.2%", sub: "33,420 of 4.62 lakh (Vahan via Autocar Professional; NextResearch calculation)" },
    { label: "Festive-season e-car retail, 2026", value: "52,104", sub: "+72.9% while all car retail fell 7.2% (FADA, 11 Oct-21 Nov)" },
    { label: "Rare-earth magnet capacity awarded", value: "4,800 of 6,000 tpa", sub: "four bidders selected, fifth pending (MHI scheme, Nov 2026)" },
  ],
  thesis: [
    {
      title: "Penetration is past the S-curve knee",
      body: "Electric car sales went from about 18,000 in FY22 to about 2 lakh in FY26, and Jan-Nov 2026 registrations rose 87% to 3.23 lakh (Vahan). Model choice has widened to SUVs from Tata, Mahindra, MG, Maruti, Kia and VinFast, and CAFE III gives every EV triple credit from April 2027.",
    },
    {
      title: "Localisation is the profit pool",
      body: "Cells, magnets and power semiconductors are still mostly imported. PLI-ACC and the ₹7,280 Cr rare-earth magnet scheme (four makers selected in Nov 2026) push that value onshore; the import-duty route for global carmakers (SPMEPCI) drew no applicants in its first window.",
    },
    {
      title: "Incumbent suppliers retool, not get replaced",
      body: "Harness, forging, casting and thermal suppliers re-use existing lines for EV platforms at higher content per vehicle - EV harness and thermal content is 2-3x an ICE car.",
    },
  ],

  developments: [
    {
      date: "8 Dec 2026",
      title: "EVs pass 10% of all vehicle retail",
      body: "FADA counted about 32.1 lakh electric vehicles of all types retailed in Jan-Nov 2026, up nearly 50%, taking EV share of all vehicle retail to 10.4% from 7.9% a year earlier. November was a record 3.45 lakh; electric car retail rose 97% to 34,746, or 7.3% of car retail against 4.1% a year earlier (Autocar Professional).",
      impact: "pos",
      tag: "Demand",
    },
    {
      date: "Dec 2026",
      title: "Electric car sales nearly double in November",
      body: "Vahan data for ten carmakers showed 33,420 electric cars registered in November 2026, up 95.5% on a year earlier (down 11% from October's 37,705). Jan-Nov 2026 reached 3.23 lakh, up 87%; Tata held 40.7% of November sales, Mahindra 23.1% and JSW MG 16.9% (Autocar Professional, 1 Dec).",
      impact: "pos",
      tag: "Demand",
    },
    {
      date: "Nov 2026",
      title: "Four rare-earth magnet makers selected",
      body: "The Heavy Industries Ministry selected Coal India, ReNew, Prozeal Green Energy and Midwest Energy under the ₹7,280 Cr magnet scheme, each for up to 1,200 tonnes a year - 4,800 of the 6,000 tonnes planned; a fifth award is pending (Energetica India, 25 Nov).",
      impact: "pos",
      tag: "Policy",
    },
    {
      date: "Nov 2026",
      title: "EVs are the festive season's fastest growers",
      body: "FADA's 42-day festive count (11 Oct-21 Nov) showed electric car retail up 72.9% to 52,104 while total car retail fell 7.2% against a GST-boosted base; all EVs crossed five lakh in a festive season for the first time (23 Nov).",
      impact: "pos",
      tag: "Demand",
    },
    {
      date: "Sep 2026",
      title: "CAFE III notified with 3x EV credit",
      body: "Fuel-efficiency rules for 1 Apr 2027-31 Mar 2032 tighten a reference fleet's limit from about 94.8 to 78.9 g CO2/km; each EV counts three times, strong hybrids 1.6 times, and credits can be traded between carmakers (30 Sep).",
      impact: "pos",
      tag: "Regulation",
    },
    {
      date: "Aug 2026",
      title: "PM E-DRIVE extended to March 2028",
      body: "The scheme now runs to 31 Mar 2028 with its outlay raised to ₹11,900 Cr; e-two-wheelers keep ₹2,500 per kWh (capped at ₹5,000), and buses, trucks and chargers stay covered. Private electric cars get no purchase subsidy (11 Aug, Autocar Professional).",
      impact: "neutral",
      tag: "Policy",
    },
  ],

  overview: {
    narrative: [
      "India now registers about 4.5-5 lakh passenger vehicles a month; electric cars were about 7% of them in November 2026 and are the fastest-growing slice, led by compact and mid-size SUVs rather than hatchbacks. Three makers - Tata, Mahindra and JSW MG - sold about four in five electric cars in Jan-Nov 2026 (Vahan).",
      "India's EV policy is production-led rather than subsidy-led: PM E-DRIVE (₹11,900 Cr, to Mar 2028) funds buses, trucks, two/three-wheelers and charging, while cars get support through PLI-Auto, PLI-ACC, 5% GST and from April 2027 the triple credit under CAFE III.",
      "The binding constraints are upstream - cells, magnets and power chips - plus public fast-charging density outside the big cities. Lower GST on small petrol cars (18% since Sep 2025) narrowed the price gap in the entry segment.",
    ],
    chart: {
      title: "Electric passenger-vehicle sales in India",
      unit: "'000 units",
      source: "Vahan / SIAM via Autocar Professional; FY27P is a NextResearch estimate from Apr-Nov 2026 registrations of about 2.6 lakh",
      points: [
        { label: "FY22", value: 18 },
        { label: "FY23", value: 48 },
        { label: "FY24", value: 90 },
        { label: "FY25", value: 107 },
        { label: "FY26", value: 200 },
        { label: "FY27P", value: 400, projected: true },
      ],
    },
    snapshot: [
      { label: "Electric car registrations, Jan-Nov 2026 (Vahan)", value: "3.23 lakh, +87%", tone: "pos" },
      { label: "EVs in Tata's / Mahindra's Nov 2026 car sales", value: "20.4% / 12.2%", tone: "pos" },
      { label: "GST on EVs vs small petrol cars", value: "5% vs 18%", tone: "neutral" },
      { label: "Cell import dependence", value: "most cells still imported", tone: "neg" },
      { label: "PLI-ACC capacity awarded", value: "40 of 50 GWh", tone: "neutral" },
      { label: "PM E-DRIVE chargers sanctioned (PIB, Jul 2026)", value: "6,562 chargers, ₹689 Cr", tone: "neutral" },
    ],
  },

  valueChain: [
    { stage: "Materials & magnets", zoneIds: ["magnets"], margin: "Thin today", moat: "high", note: "Rare-earth processing is China-dominated; India is building first scale capacity." },
    { stage: "Cells & battery packs", zoneIds: ["battery", "bms"], margin: "8-12% EBITDA", moat: "high", note: "Largest cost pool; scale and chemistry know-how decide winners." },
    { stage: "Drivetrain & electronics", zoneIds: ["motor", "power_elec", "thermal"], margin: "15-25% EBITDA", moat: "medium", note: "Motors, inverters, e-axles - where listed suppliers already earn the best margins." },
    { stage: "Body, harness & precision parts", zoneIds: ["harness", "chassis", "cluster"], margin: "10-15% EBITDA", moat: "medium", note: "Incumbents retool existing lines; higher content per EV." },
    { stage: "Vehicle OEMs", zoneIds: ["oem"], margin: "Low/negative on EVs", moat: "medium", note: "Passenger-EV programmes are still sub-scale; e-bus makers (Olectra, JBM) earn on contracted state fleet orders. Profitability is tied to localisation." },
    { stage: "Charging & energy", zoneIds: ["charging"], margin: "Early, utilisation-led", moat: "low", note: "Asset-heavy; returns depend on fleet growth and site utilisation." },
  ],

  drivers: [
    { title: "Falling battery costs", metric: "~$100/kWh LFP packs", body: "LFP pack prices near $100/kWh bring EV total cost of ownership below petrol within 3-4 years for typical urban use; Mahindra and MG also offer battery rental to cut the upfront price." },
    { title: "Model availability", metric: "8 carmakers above 6,000 EVs (Jan-Nov 2026)", body: "Eight carmakers each sold more than 6,000 electric cars in Jan-Nov 2026 (Vahan), with SUVs from Tata, Mahindra, MG, Maruti (e Vitara), Kia (Syros EV) and VinFast across ₹10-30 lakh." },
    { title: "CAFE III credits", metric: "3x credit per EV from Apr 2027", body: "Tighter fleet CO2 limits from April 2027 make every EV sold count triple, pushing carmakers that are behind (and their dealers) to sell EVs or buy credits." },
    { title: "Production-linked incentives", metric: "₹51,000 Cr+ across schemes", body: "PLI-Auto (₹25,938 Cr), PLI-ACC (₹18,100 Cr) and the rare-earth magnet scheme (₹7,280 Cr) reward domestic value addition rather than vehicle sales." },
  ],
  mix: {
    title: "Electric car registrations by carmaker, Jan-Nov 2026 (3.23 lakh units)",
    source: "Vahan via Autocar Professional (1 Dec 2026); Others derived as the remainder",
    slices: [
      { label: "Tata Motors", value: 40.9 },
      { label: "Mahindra", value: 23.3 },
      { label: "JSW MG", value: 18.9 },
      { label: "Others", value: 16.9 },
    ],
  },

  pestle: {
    political: [
      { point: "Clear national push for EV manufacturing (PLI-Auto, PLI-ACC, the magnet scheme), though the SPMEPCI import route drew no applicants.", impact: "pos" },
      { point: "Dependence on China for cells and rare earths makes supply exposed to geopolitics.", impact: "neg" },
    ],
    economic: [
      { point: "Lower running cost (~₹1-1.5/km vs ₹6-7/km petrol) drives fleet and high-usage adoption.", impact: "pos" },
      { point: "GST at 18% on small petrol cars (since Sep 2025) and a repo-rate rise to 6.00% (4 Dec 2026) make the EV price gap and loan costs harder to bridge.", impact: "neg" },
    ],
    social: [
      { point: "Urban buyers' preference for SUVs matches where EV launches are concentrated.", impact: "pos" },
      { point: "Range anxiety and resale-value uncertainty still deter first-time buyers.", impact: "neg" },
    ],
    technological: [
      { point: "LFP and cell-to-pack designs cut cost; sodium-ion is an emerging lithium-free option.", impact: "pos" },
      { point: "Software-defined vehicles shift value to electronics and software - a gap for traditional suppliers.", impact: "neutral" },
    ],
    legal: [
      { point: "CAFE III (notified 30 Sep 2026, from 1 Apr 2027) tightens fleet CO2 limits and gives EVs 3x credit, pushing carmakers to sell more EVs.", impact: "pos" },
      { point: "Domestic value-addition (DVA) audits under the PLI schemes create compliance risk for suppliers that still import key parts.", impact: "neutral" },
    ],
    environmental: [
      { point: "Grid still ~70% coal-fired, but well-to-wheel emissions fall as renewables scale.", impact: "neutral" },
      { point: "Battery recycling rules (EPR under Battery Waste Management Rules) create a circular-material industry.", impact: "pos" },
    ],
  },

  beneficiaries: [
    { key: "tmpv", tier: "core", why: "EV market leader; Nexon/Punch/Curvv/Harrier.ev on dedicated acti.ev platform." },
    { key: "mm", tier: "core", why: "Born-electric BE/XEV SUVs on INGLO platform; fastest share gainer." },
    { key: "sonablw", tier: "direct", why: "Traction motors and differential assemblies; EV is the majority of revenue." },
    { key: "unominda", tier: "direct", why: "EV controllers, chargers and motors with JV partners; broad content per car." },
    { key: "msumi", tier: "direct", why: "~40% of India's harness market; high-voltage harness content per EV is ~2x ICE." },
    { key: "exide", tier: "direct", why: "12 GWh Li-ion cell plant in Bengaluru; first large domestic cell maker." },
    { key: "amararaja", tier: "direct", why: "16 GWh giga-corridor in Telangana for cells and packs." },
    { key: "tataPowerEV", tier: "indirect", why: "One of India's largest public/captive charging networks." },
    { key: "kpit", tier: "indirect", why: "Powertrain, BMS and software-defined-vehicle software for global OEMs." },
    { key: "subros", tier: "indirect", why: "Battery thermal management and EV HVAC systems." },
  ],

  companyNews: [
    { key: "tmpv", date: "Dec 2026", development: "Registered 13,611 electric cars in November 2026 (40.7% share) and 1,32,133 in Jan-Nov, up 91%; EVs were 20.4% of its car registrations in November against 12.5% a year earlier (Vahan via Autocar Professional, 1 Dec).", impact: "The market leader's EV mix is now a fifth of its volume, which helps it under CAFE III.", tone: "pos" },
    { key: "mm", date: "Dec 2026", development: "Registered 7,717 electric SUVs in November 2026, more than double a year earlier, and 75,166 in Jan-Nov; EVs were 12.2% of its car registrations in November (Vahan via Autocar Professional, 1 Dec).", impact: "A second scale EV platform (INGLO) lifts volumes for local motor, harness and thermal suppliers.", tone: "pos" },
    { key: "exide", date: "2025-26", development: "Building its Bengaluru lithium-ion cell plant through subsidiary Exide Energy Solutions, planned at 12 GWh.", impact: "Among the first meaningful domestic cell sources - reduces import dependence for packs once at scale.", tone: "pos" },
    { key: "sonablw", date: "2025", development: "China's April 2025 rare-earth export licensing disrupted magnet supply, forcing alternate sourcing and work on magnet-light motors.", impact: "Shows rare-earth risk sits with motor makers first - the gap India's magnet scheme now aims to close.", tone: "neg" },
  ],

  risks: [
    { risk: "Rare-earth or cell supply shock from China", mitigant: "Magnet scheme (4,800 tpa awarded), PLI-ACC giga-plants, magnet-free motor designs", severity: "high" },
    { risk: "Price war erodes carmaker and supplier margins", mitigant: "Localisation lowers cost; scale players gain share", severity: "medium" },
    { risk: "Slow charging build-out outside the big cities", mitigant: "PM E-DRIVE charger funding to Mar 2028; carmaker-led networks", severity: "medium" },
    { risk: "PLI-ACC delays leave cells imported for longer", mitigant: "Penalty clauses; private projects outside PLI", severity: "medium" },
  ],
  outlook: {
    bull: "Penetration reaches 15-18% by FY30 as sub-₹10 lakh EVs arrive, CAFE III credits push every carmaker in and cell and magnet localisation cut pack costs.",
    base: "Penetration of about 12-14% by FY30 (around 8 lakh cars a year) with suppliers localising motors, harnesses, packs and magnets.",
    bear: "Higher loan rates, cheaper small petrol cars and supply shocks stall penetration around 8-9%.",
  },
  reading: [
    { title: "Global EV Outlook 2025", source: "International Energy Agency", url: "https://www.iea.org/reports/global-ev-outlook-2025", year: "2025" },
    { title: "Electric car sales nearly double in November, cross 3 lakh units in 2026", source: "Autocar Professional (Vahan data)", url: "https://www.autocarpro.in/news/electric-car-sales-nearly-double-in-november-cross-3-lakh-units-in-2026-136269", year: "2026" },
    { title: "Coal India, ReNew, Prozeal, Midwest Energy selected under ₹7,280 Cr rare earth magnet scheme", source: "Energetica India", url: "https://www.energetica-india.net/news/coal-india-renew-prozeal-midwest-energy-selected-under-inr-7280-cr-rare-earth-magnet-scheme", year: "2026" },
    { title: "PM E-DRIVE scheme", source: "Ministry of Heavy Industries", url: "https://heavyindustries.gov.in/" },
    { title: "Electric car sales jump 84% in FY26; Tata, MG maintain lead", source: "Autocar Professional", url: "https://www.autocarpro.in/news/electric-car-sales-jump-84-in-fy26-tata-mg-maintain-lead-131930", year: "2026" },
  ],
};
