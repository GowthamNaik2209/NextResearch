// The what-if scenarios every index page shares (Nifty 50, Nifty 500, Midcap 150, Smallcap 250):
// macro shocks, the industry zones they touch and how hard, and a real past episode. Impacts
// reference the NSE industry zone ids (./keys.ts INDUSTRY_ZONE); an index keeps the impacts on the
// zones it has, so impacts on the newer industries (chem, realty, textiles, media, diversified) go
// after the existing ones and the Nifty 50, which has none of them, keeps its order. Company notes
// live with the stock in ./stock-notes.ts, and each index's tweaks (./tweaks.ts, and the Nifty 50's
// in ../nifty50.extras.ts) can replace a story or adjust an impact. Shared stories name no company.
// A scenario with `only` (the size scenarios on mid and small-cap flows) shows on those indices
// alone, never on the Nifty 50. Editorial readings, not forecasts.
//
// The browser's scenario code imports this file: keep it free of sector definitions and of the
// generated constituent records.
import type { Scenario, ScenarioImpact, ScenarioSection, StockImpact } from "../../scenarios";
import type { BroadIndexSlug } from "./keys";
import { STOCK_NOTES } from "./stock-notes";

type Sev = 1 | 2 | 3;
type Eff = "headwind" | "tailwind";
const S = (zone: string, severity: Sev, why: string, effect?: Eff): ScenarioImpact => ({ zone, severity, why, effect });

export type IndexSlug = "nifty50" | BroadIndexSlug;

/** A scenario without its company notes; `only` limits it to those indices (absent: every index). */
export type SharedScenario = Omit<Scenario, "stocks"> & { only?: IndexSlug[] };

/** One index's changes to the shared library: a replacement story, or impact fields by scenario id and zone id. */
export type IndexTweaks = {
  story?: Record<string, string>;
  impacts?: Record<string, Partial<Record<string, Partial<Omit<ScenarioImpact, "zone">>>>>;
};

export const SHARED_SECTIONS: ScenarioSection[] = [
  { id: "rates", title: "Rates & liquidity" },
  { id: "inflation", title: "Inflation" },
  { id: "currency", title: "Rupee & external" },
  { id: "commodities", title: "Commodities" },
  { id: "growth", title: "Growth & consumption" },
  { id: "fiscal", title: "Budget & policy" },
  { id: "global", title: "Global" },
  { id: "flows", title: "Market flows" },
  { id: "geopolitics", title: "Geopolitics" },
];

export const SHARED_SCENARIOS: SharedScenario[] = [
  // ---------------------------------------------------------------- Rates & liquidity
  {
    id: "rbi-cuts",
    section: "rates",
    title: "RBI turns back to rate cuts",
    blurb: "Lower policy rates and easier bank liquidity",
    story:
      "When inflation is low the RBI can cut its policy rate and add liquidity to the banking system. Loans get cheaper and rate-sensitive buying (cars, homes, durables) picks up. NBFCs, which borrow in the bond market, gain most because their funding costs fall quickly; banks lend more, but their margins dip at first because loans reprice faster than deposits. Lower yields also lift richly valued growth stocks.",
    effect: "tailwind",
    impacts: [
      S("fin", 2, "Lenders: more credit demand and cheaper funding"),
      S("auto", 2, "Cheaper vehicle loans"),
      S("durables", 1, "Home upgrades and discretionary spend"),
      S("constmat", 2, "Housing demand for cement"),
      S("construction", 1, "Cheaper project finance"),
      S("consvc", 1, "Growth stocks rerate when yields fall"),
      S("power", 1, "Lower borrowing costs on large capex"),
      S("realty", 2, "Cheaper home loans lift housing sales; developers borrow for less"),
    ],
    episode: {
      label: "RBI easing cycle, Feb-Jun 2025",
      from: "2025-02-06",
      to: "2025-06-06",
      note: "The RBI cut three times from 7 Feb 2025, ending with a 50 bp cut and a CRR cut on 6 Jun. The window also holds April's US tariff shock and rebound, so it is a fair but noisy analogue.",
    },
  },
  {
    id: "rbi-hikes",
    section: "rates",
    title: "RBI hikes to fight inflation",
    blurb: "Policy rate up and liquidity drained",
    story:
      "If inflation runs hot the RBI raises rates and pulls liquidity out of the banks. EMIs rise and rate-sensitive buying slows. Banks with lots of floating-rate loans often earn more at first because loans reprice before deposits, but NBFCs pay more to borrow straight away. Expensive growth stocks derate as bond yields climb.",
    effect: "headwind",
    impacts: [
      S("fin", 2, "Slower credit and dearer funding for non-bank lenders"),
      S("auto", 2, "Costlier vehicle loans"),
      S("durables", 2, "Discretionary spend slows"),
      S("consvc", 2, "Growth stocks derate as yields rise"),
      S("constmat", 1, "Housing demand cools"),
      S("construction", 1, "Costlier project finance"),
      S("realty", 2, "Dearer home loans slow housing sales"),
    ],
    episode: {
      label: "RBI hiking cycle, 2022-23",
      from: "2022-05-02",
      to: "2023-02-08",
      note: "From the off-cycle hike on 4 May 2022 to the last hike on 8 Feb 2023. A long window that also holds the Fed's hikes and the crude spike's fade.",
    },
  },
  {
    id: "nbfc-funding-freeze",
    section: "rates",
    title: "NBFC funding freezes up",
    blurb: "A big default makes lenders shun non-bank lenders",
    story:
      "NBFCs fund themselves with short-term paper and bank lines. When a large borrower defaults, mutual funds and banks pull back from the whole group, and NBFCs must slow lending to protect liquidity. Vehicle, consumer and small-business credit dries up, while deposit-rich banks pick up share.",
    effect: "headwind",
    impacts: [
      S("fin", 2, "Credit tightens across the system"),
      S("auto", 2, "Vehicle finance dries up"),
      S("durables", 1, "Point-of-sale finance slows"),
      S("constmat", 1, "Developers lose funding"),
      S("realty", 3, "Developers rely on non-bank lenders for land and construction loans"),
    ],
    episode: {
      label: "IL&FS default, Sep-Oct 2018",
      from: "2018-08-31",
      to: "2018-10-26",
      note: "IL&FS defaults in September 2018 froze NBFC funding and DHFL crashed. Crude was high and the rupee weak at the same time, so not every fall is about funding.",
    },
  },
  // ---------------------------------------------------------------- Inflation
  {
    id: "food-inflation",
    section: "inflation",
    title: "Food prices flare up",
    blurb: "Vegetables, pulses and milk push inflation up",
    story:
      "Food is a large share of India's consumer price basket. A spike in vegetables, pulses or milk pushes headline inflation up, squeezes household budgets and delays RBI rate cuts. Food companies face higher input costs they can pass on only with a lag, and rural and entry-level buying softens.",
    effect: "headwind",
    impacts: [
      S("fmcg", 2, "Input costs up; volumes soften"),
      S("fin", 1, "Rate cuts pushed back"),
      S("auto", 1, "Entry-level buyers squeezed"),
      S("consvc", 1, "Discretionary spend squeezed"),
    ],
    episode: {
      label: "Tomato-led inflation spike, Jul-Aug 2023",
      from: "2023-07-12",
      to: "2023-08-31",
      note: "Vegetable prices pushed CPI to about 7.4% in July 2023 and the RBI drained liquidity with an incremental CRR. The market was steady overall, so a loose analogue.",
    },
  },
  {
    id: "inflation-cools",
    section: "inflation",
    title: "Inflation falls to multi-year lows",
    blurb: "Cheap food and fuel give the RBI room",
    story:
      "When food and fuel prices are soft, inflation drops well below the RBI's target. Real incomes rise, input costs ease for consumer companies, and the RBI gains room to cut. Lenders and rate-sensitive consumption gain most.",
    effect: "tailwind",
    impacts: [
      S("fin", 2, "Room for rate cuts lifts credit"),
      S("fmcg", 2, "Input costs ease; real incomes rise"),
      S("auto", 2, "Affordability improves"),
      S("durables", 1, "Discretionary spend picks up"),
      S("consvc", 1, "Urban spend improves"),
      S("constmat", 1, "Housing demand"),
      S("realty", 1, "Room for rate cuts helps housing"),
    ],
    episode: {
      label: "Record-low CPI, May-Aug 2017",
      from: "2017-05-12",
      to: "2017-08-02",
      note: "CPI fell to what was then a record low, about 1.5%, in June 2017 and the RBI cut on 2 Aug 2017. A fair analogue for disinflation lifting the market.",
    },
  },
  // ---------------------------------------------------------------- Rupee & external
  {
    id: "rupee-slide",
    section: "currency",
    title: "Rupee slides sharply",
    blurb: "Capital flight drives the rupee to new lows",
    story:
      "A sharp fall in the rupee raises the cost of imported oil, gold, electronics and dollar loans, and forces the RBI to defend it by tightening liquidity. Exporters earning in dollars gain: IT services, drugmakers and carmakers with large overseas sales. Importers and dollar borrowers, above all airlines, lose.",
    effect: "headwind",
    impacts: [
      S("it", 3, "Dollar revenue, rupee costs", "tailwind"),
      S("health", 2, "US sales worth more in rupees", "tailwind"),
      S("fin", 2, "RBI tightens liquidity; FPIs sell"),
      S("auto", 1, "Imported parts cost more"),
      S("services", 2, "Dollar costs at airlines"),
      S("durables", 1, "Imported inputs and gold dearer"),
      S("consvc", 1, "Rate fears hit growth stocks"),
      S("chem", 1, "Exporters earn more in rupees, though imported feedstock costs more", "tailwind"),
      S("textiles", 1, "Export earnings worth more in rupees", "tailwind"),
      S("realty", 2, "Tighter liquidity and rate fears hit developers"),
    ],
    episode: {
      label: "Taper tantrum, 2013",
      from: "2013-05-22",
      to: "2013-08-28",
      note: "Bernanke's taper hint on 22 May 2013 sent the rupee to a record low on 28 Aug. A close analogue: IT and pharma rose while banks and importers fell.",
    },
  },
  {
    id: "rupee-rebound",
    section: "currency",
    title: "Rupee strengthens",
    blurb: "Inflows and a credible RBI lift the rupee",
    story:
      "When foreign money flows back and the RBI rebuilds confidence, the rupee recovers. Imported inflation eases and rate fears fade, helping banks and importers. Dollar earners give back some of their currency gains.",
    effect: "tailwind",
    impacts: [
      S("fin", 2, "Liquidity eases; FPIs return"),
      S("services", 2, "Dollar costs fall at airlines"),
      S("auto", 1, "Imported parts cheaper"),
      S("durables", 1, "Imported inputs cheaper"),
      S("it", 2, "Rupee value of dollar revenue falls", "headwind"),
      S("health", 1, "US sales worth less in rupees", "headwind"),
      S("realty", 1, "Liquidity eases; rate fears fade"),
      S("textiles", 1, "Export earnings worth less in rupees", "headwind"),
    ],
    episode: {
      label: "Rajan's rupee rescue, Sep-Oct 2013",
      from: "2013-08-28",
      to: "2013-10-31",
      note: "From the record low, the rupee recovered after Raghuram Rajan took over on 4 Sep 2013 with an FCNR deposit swap window, helped by the Fed delaying its taper. A close analogue.",
    },
  },
  {
    id: "us-tariffs-india",
    section: "currency",
    title: "US raises tariffs on India",
    blurb: "Steep US duties on Indian goods",
    story:
      "High US tariffs on Indian goods hit labour-heavy exports first (textiles, gems, shrimp). The wider market feels it through a weaker rupee, foreign selling and doubts about export-led manufacturing. Services exports are not tariffed, but sentiment towards US-facing businesses sours.",
    effect: "headwind",
    impacts: [
      S("fin", 1, "FPI selling and weaker sentiment"),
      S("health", 1, "Tariff threat on drug exports"),
      S("metals", 1, "Steel and aluminium already face US duties"),
      S("services", 1, "Export cargo slows"),
      S("auto", 1, "Component and vehicle exports exposed"),
      S("textiles", 3, "Garments and home textiles face the full US duty"),
      S("chem", 1, "Some chemical exports to the US face duties"),
    ],
    episode: {
      label: "US tariffs on India, Aug 2025",
      from: "2025-07-30",
      to: "2025-08-29",
      note: "The US announced a 25% tariff on India on 30 Jul 2025 and doubled it to 50% from 27 Aug over Russian oil; the rupee hit new lows. The Nifty dipped modestly, since most hit exporters are outside it.",
    },
  },
  // ---------------------------------------------------------------- Commodities
  {
    id: "crude-spike",
    section: "commodities",
    title: "Crude oil spikes",
    blurb: "Brent jumps on a supply shock",
    story:
      "India imports most of its oil, so a sharp rise in crude widens the trade deficit, weakens the rupee and lifts inflation, which delays rate cuts. Airlines, paint makers and carmakers face higher costs. Oil producers earn more per barrel unless the government taxes the windfall, and IT and pharma exporters gain from a weaker rupee.",
    effect: "headwind",
    impacts: [
      S("oilgas", 2, "Producers earn more per barrel", "tailwind"),
      S("services", 3, "Jet fuel and freight costs"),
      S("durables", 2, "Paint inputs are crude-linked"),
      S("auto", 2, "Fuel costs and inflation hurt demand"),
      S("fmcg", 1, "Packaging and freight costs rise"),
      S("fin", 2, "Inflation delays rate cuts; FPI outflows"),
      S("constmat", 1, "Fuel and freight costs"),
      S("consvc", 1, "Delivery costs and squeezed spend"),
      S("it", 1, "Weaker rupee lifts margins", "tailwind"),
      S("health", 1, "Weaker rupee helps US earnings", "tailwind"),
      S("chem", 2, "Crude-linked feedstock costs rise"),
      S("textiles", 1, "Synthetic fibre and freight costs rise"),
    ],
    episode: {
      label: "Russia-Ukraine crude spike, Feb-Mar 2022",
      from: "2022-02-23",
      to: "2022-03-08",
      note: "Russia invaded Ukraine on 24 Feb 2022 and Brent closed near $128 on 8 Mar. A clean but short window; war fears hit everything at once.",
    },
  },
  {
    id: "crude-slump",
    section: "commodities",
    title: "Crude oil collapses",
    blurb: "Global oversupply halves oil prices",
    story:
      "A collapse in crude is one of the best things that can happen to India's economy: the import bill shrinks, inflation falls, the rupee steadies and the government can raise fuel taxes. Airlines and paint makers widen margins, while oil producers' realisations drop.",
    effect: "tailwind",
    impacts: [
      S("oilgas", 2, "Lower realisations for producers", "headwind"),
      S("services", 3, "Jet fuel costs fall"),
      S("durables", 2, "Cheaper paint inputs"),
      S("auto", 2, "Lower running costs and inflation"),
      S("fmcg", 1, "Packaging and freight cheaper"),
      S("fin", 2, "Lower inflation and room for rate cuts"),
      S("constmat", 1, "Fuel costs fall"),
      S("consvc", 1, "Delivery costs ease"),
      S("chem", 2, "Cheaper crude-linked feedstock"),
      S("textiles", 1, "Cheaper synthetic fibre and freight"),
    ],
    episode: {
      label: "Oil crash, Sep 2014-Jan 2015",
      from: "2014-09-01",
      to: "2015-01-14",
      note: "Brent fell from about $100 to under $50 by mid-January 2015 as OPEC refused to cut. The Nifty was also riding the 2014 election rally, so not all gains are oil.",
    },
  },
  {
    id: "metals-upcycle",
    section: "commodities",
    title: "China stimulus lifts metals",
    blurb: "Beijing's stimulus drives steel and aluminium up",
    story:
      "China consumes about half the world's steel and aluminium. A big stimulus lifts global metal prices and cuts the flood of cheap Chinese exports, so Indian steel and aluminium makers earn more per tonne. Users of steel pay more, and foreign money can rotate out of India into cheaper Chinese stocks.",
    effect: "tailwind",
    impacts: [
      S("metals", 3, "Higher metal prices per tonne"),
      S("construction", 1, "Steel costs on fixed-price projects", "headwind"),
      S("auto", 1, "Steel and aluminium input costs", "headwind"),
      S("fin", 1, "FPIs rotate to China", "headwind"),
    ],
    episode: {
      label: "China stimulus, Sep-Oct 2024",
      from: "2024-09-23",
      to: "2024-10-03",
      note: "China's rate cuts and property support from 24 Sep 2024 lifted metals; the Nifty hit its record on 26-27 Sep and then fell as foreign money moved to China. A close analogue.",
    },
  },
  {
    id: "china-metal-glut",
    section: "commodities",
    title: "China dumps cheap metal",
    blurb: "A Chinese slowdown floods markets with steel",
    story:
      "When China's own demand falls, its mills export the surplus at low prices. Steel and aluminium prices drop worldwide and imports undercut Indian producers until safeguard duties step in. Steel users pay less, but a Chinese slowdown also hurts global risk appetite.",
    effect: "headwind",
    impacts: [
      S("metals", 3, "Lower prices and cheap imports"),
      S("construction", 1, "Cheaper steel inputs", "tailwind"),
      S("auto", 1, "Cheaper steel and aluminium", "tailwind"),
      S("fin", 1, "Global risk-off"),
      S("chem", 1, "A Chinese slowdown also brings cheap chemical exports"),
    ],
    episode: {
      label: "Yuan devaluation, Aug 2015",
      from: "2015-08-10",
      to: "2015-08-24",
      note: "China devalued the yuan on 11 Aug 2015 and markets crashed on 24 Aug as fears of a Chinese slowdown spread. Short and broad-based: everything fell, metals most.",
    },
  },
  // ---------------------------------------------------------------- Growth & consumption
  {
    id: "rural-boom",
    section: "growth",
    title: "Strong monsoon lifts rural demand",
    blurb: "A good monsoon and higher farm incomes",
    story:
      "A strong monsoon raises farm output and incomes. Rural households buy more tractors, two-wheelers, entry cars and everyday goods, and lenders to small businesses and vehicle owners see better repayments. Food inflation eases, giving the RBI room to cut. Strong hydro output and cooler months can soften power and coal demand.",
    effect: "tailwind",
    impacts: [
      S("fmcg", 3, "Rural volume growth for staples"),
      S("auto", 2, "Tractors, two-wheelers and entry cars"),
      S("fin", 1, "Better rural repayments"),
      S("durables", 1, "Spillover into discretionary spend"),
      S("constmat", 1, "Rural housing demand"),
      S("chem", 1, "Farm-input makers: fertiliser and crop-protection demand rises with sowing"),
    ],
    episode: {
      label: "Normal monsoon after two droughts, 2016",
      from: "2016-06-01",
      to: "2016-09-30",
      note: "The 2016 monsoon came in near normal after deficient 2014 and 2015 seasons, and rural plays rallied. The Nifty was also rising on global liquidity, so a loose analogue.",
    },
  },
  {
    id: "monsoon-fails",
    section: "growth",
    title: "Monsoon fails",
    blurb: "A deficient monsoon hits farm incomes",
    story:
      "A weak monsoon cuts crop output, raises food prices and leaves farm households with less to spend. Tractors, two-wheelers and rural staples slow first; rural lenders see repayments slip. Higher food inflation delays rate cuts. Power demand rises as farms pump more groundwater in the heat.",
    effect: "headwind",
    impacts: [
      S("fmcg", 3, "Rural volumes slow"),
      S("auto", 2, "Tractors and two-wheelers slow"),
      S("fin", 1, "Food inflation delays cuts; rural stress"),
      S("durables", 1, "Discretionary spend slows"),
      S("constmat", 1, "Rural housing slows"),
      S("chem", 1, "Farm-input makers: fertiliser and crop-protection sales fall"),
    ],
  },
  {
    id: "cash-crunch",
    section: "growth",
    title: "Sudden cash crunch",
    blurb: "A currency shock freezes the cash economy",
    story:
      "Much of India's retail trade, jewellery, real estate and rural spending runs on cash. A sudden withdrawal of notes freezes that spending for weeks: two-wheelers, jewellery and property slow sharply. Banks are flooded with deposits, and digital payments gain share.",
    effect: "headwind",
    impacts: [
      S("auto", 2, "Two-wheeler and rural buying stalls"),
      S("fmcg", 2, "Wholesale channel disrupted"),
      S("durables", 2, "Cash purchases freeze"),
      S("constmat", 2, "Property and cash construction stall"),
      S("fin", 1, "NBFC and microfinance collections disrupted"),
      S("realty", 3, "Property deals that lean on cash freeze"),
      S("textiles", 1, "The wholesale cloth trade runs on cash"),
    ],
    episode: {
      label: "Demonetisation, Nov-Dec 2016",
      from: "2016-11-08",
      to: "2016-12-26",
      note: "On 8 Nov 2016 the government withdrew ₹500 and ₹1,000 notes; the market fell to a late-December low. Trump's election and a US rate hike in the same weeks add noise.",
    },
  },
  // ---------------------------------------------------------------- Budget & policy
  {
    id: "capex-budget",
    section: "fiscal",
    title: "Budget doubles down on capex",
    blurb: "A big jump in government infrastructure spending",
    story:
      "A budget that raises public capital spending sharply sends orders to roads, rail, defence and power. Contractors, cement and steel see demand first; banks lend to projects. Heavy borrowing to pay for it can push bond yields up, which tempers the gain for rate-sensitive stocks.",
    effect: "tailwind",
    impacts: [
      S("construction", 3, "Project awards and billing"),
      S("constmat", 3, "Cement demand"),
      S("capgoods", 2, "Defence capital outlay"),
      S("metals", 2, "Steel demand"),
      S("power", 2, "Grid and generation spending"),
      S("services", 1, "Freight and logistics"),
      S("fin", 1, "Project lending"),
    ],
    episode: {
      label: "Capex budget, Feb 2021",
      from: "2021-01-29",
      to: "2021-02-05",
      note: "The 1 Feb 2021 budget raised capital spending sharply and opened asset sales and bank privatisation; the Nifty jumped about 10% in the week. A close analogue.",
    },
  },
  {
    id: "consumption-tax-relief",
    section: "fiscal",
    title: "Tax cuts for consumers",
    blurb: "Lower GST and income tax put money in pockets",
    story:
      "Cutting taxes on everyday goods and on middle-class incomes leaves households more to spend. Cars, two-wheelers, cement and staples gain most because their prices fall directly; retailers and consumer lenders follow. In 2025 the budget cut income tax in February and the GST Council cut rates on many goods from 22 Sep, with a new 40% slab for luxury items such as big cars and bikes.",
    effect: "tailwind",
    impacts: [
      S("auto", 3, "Small cars and bikes moved from 28% to 18% GST"),
      S("fmcg", 2, "Lower GST on many daily goods"),
      S("constmat", 2, "Cement moved from 28% to 18% GST"),
      S("consvc", 1, "More spending money"),
      S("fin", 1, "Consumer credit demand"),
      S("textiles", 1, "Lower GST on man-made fibre, yarn and lower-priced clothing"),
      S("realty", 1, "Cheaper cement and more money for homes"),
      S("media", 1, "More spending money for leisure"),
    ],
    episode: {
      label: "GST rate cuts, Aug-Sep 2025",
      from: "2025-08-14",
      to: "2025-09-22",
      note: "The PM announced GST reform on 15 Aug 2025; the Council cut rates on 3 Sep, effective 22 Sep. Autos led; US tariffs weighed on the wider market in the same weeks.",
    },
  },
  {
    id: "corporate-tax-cut",
    section: "fiscal",
    title: "Corporate tax cut",
    blurb: "A sharp cut in the base corporate tax rate",
    story:
      "A cut in corporate tax raises after-tax profit straight away for companies that pay the full rate - mostly domestic banks, consumer and auto companies. Exporters in tax-holiday zones and loss-makers gain little. It also improves the case for new factories over time.",
    effect: "tailwind",
    impacts: [
      S("fin", 3, "Full-rate taxpayers; profits rise directly"),
      S("fmcg", 2, "High-tax domestic earners"),
      S("auto", 2, "Domestic earners"),
      S("durables", 2, "High-tax domestic earners"),
      S("constmat", 1, "Domestic earners"),
      S("consvc", 1, "Domestic earners"),
      S("chem", 2, "Domestic makers paying near the full rate"),
      S("textiles", 1, "Domestic earners"),
      S("media", 1, "Domestic earners"),
    ],
    episode: {
      label: "Corporate tax cut, Sep 2019",
      from: "2019-09-19",
      to: "2019-09-23",
      note: "On 20 Sep 2019 the government cut the base rate from 30% to 22%; the Nifty had its biggest one-day gain in a decade. A close analogue.",
    },
  },
  {
    id: "weak-mandate",
    section: "fiscal",
    title: "Election delivers a weak mandate",
    blurb: "A coalition government replaces a majority",
    story:
      "A weaker mandate raises doubts that capex, privatisation and reform will continue at the same pace, and points to more welfare spending. State-owned companies and capex plays fall hardest; consumer staples hold up as rural spending gets more weight.",
    effect: "headwind",
    impacts: [
      S("power", 3, "State-owned utilities tied to capex policy"),
      S("capgoods", 3, "Defence PSU and policy-driven orders"),
      S("construction", 2, "Capex pace in doubt"),
      S("oilgas", 2, "State-owned producers"),
      S("metals", 2, "Policy-sensitive names"),
      S("services", 2, "Infrastructure-linked names"),
      S("fin", 2, "PSU banks and broader selling"),
      S("constmat", 1, "Capex pace in doubt"),
      S("fmcg", 1, "Welfare and rural spending gain weight", "tailwind"),
      S("realty", 2, "Stocks that swing the most are sold first"),
    ],
    episode: {
      label: "Election results, 4 Jun 2024",
      from: "2024-06-03",
      to: "2024-06-04",
      note: "The BJP fell short of a majority; the Nifty fell about 6% in a day, led by PSUs and Adani stocks, and recovered within days. A sharp, one-day analogue.",
    },
  },
  // ---------------------------------------------------------------- Global
  {
    id: "global-crisis",
    section: "global",
    title: "Global financial crisis",
    blurb: "A Western banking crash freezes credit worldwide",
    story:
      "A global banking crisis freezes credit, crushes commodity prices and drives foreign investors out of emerging markets. Indian banks, metals, real estate and capex plays fall hardest as funding dries up and orders are cancelled. Consumer staples and drugmakers fall least.",
    effect: "headwind",
    impacts: [
      S("fin", 3, "Funding freezes; FPIs sell"),
      S("metals", 3, "Commodity prices collapse"),
      S("construction", 3, "Orders and funding dry up"),
      S("oilgas", 2, "Crude and refining margins fall"),
      S("constmat", 2, "Building slows"),
      S("auto", 2, "Credit and demand freeze"),
      S("it", 2, "Western clients cut spend"),
      S("power", 2, "Capex plays sold"),
      S("services", 2, "Trade and travel slow"),
      S("durables", 1, "Discretionary spend slows"),
      S("telecom", 1, "Defensive but sold"),
      S("fmcg", 1, "Defensive; falls least"),
      S("health", 1, "Defensive; falls least"),
      S("realty", 3, "Funding dries up and buyers wait"),
      S("chem", 2, "Global demand and chemical prices fall"),
      S("textiles", 2, "Export orders cancelled"),
      S("diversified", 2, "Holdings sold with the market"),
      S("media", 1, "Advertising budgets cut"),
    ],
    episode: {
      label: "Lehman collapse, Sep-Oct 2008",
      from: "2008-09-12",
      to: "2008-10-27",
      note: "Lehman Brothers failed on 15 Sep 2008 and the Nifty hit its crisis closing low on 27 Oct. The full bear market ran from Jan 2008 to Mar 2009.",
    },
  },
  {
    id: "us-tech-slowdown",
    section: "global",
    title: "US tech spending slows",
    blurb: "A US slowdown, tariffs or visa curbs hit outsourcing budgets",
    story:
      "If US companies cut IT budgets - because of a slowdown, new tariffs on services, or higher H-1B and onshore staffing costs - Indian IT firms see fewer new deals and slower growth. AI-led price cuts on existing work add to the pressure. The rupee may weaken, partly cushioning margins. Pharma faces its own tariff risk in the same environment.",
    effect: "headwind",
    impacts: [
      S("it", 3, "Fewer deals, slower growth and higher onshore costs"),
      S("health", 1, "US tariff or pricing risk on drug exports"),
      S("auto", 1, "Export volumes and overseas units exposed to US demand"),
      S("fin", 1, "FPI flows may slow"),
      S("realty", 1, "Office leasing by tech firms slows"),
    ],
    episode: {
      label: "H-1B fee shock, Sep 2025",
      from: "2025-09-19",
      to: "2025-09-26",
      note: "A US proclamation on 19 Sep 2025 set a $100,000 fee for new H-1B visas and IT stocks fell. It raised costs rather than cutting demand, so an imperfect analogue.",
    },
  },
  {
    id: "global-tariff-war",
    section: "global",
    title: "Global tariff war",
    blurb: "Sweeping US tariffs spark a global selloff",
    story:
      "Sweeping tariffs raise recession fears worldwide. Metals and crude fall on weaker demand, exporters to the US face direct duties, and foreign investors cut risk. India is less export-dependent than most, so domestic consumption plays hold up better, and cheaper oil is a cushion.",
    effect: "headwind",
    impacts: [
      S("metals", 3, "Global demand fears"),
      S("auto", 2, "Exports and overseas units exposed"),
      S("it", 2, "US client budgets in doubt"),
      S("health", 2, "Drug tariff threats"),
      S("oilgas", 2, "Crude falls on recession fears"),
      S("fin", 2, "FPI selling"),
      S("services", 1, "Trade volumes"),
      S("chem", 2, "Exports exposed and cheap Chinese supply diverted elsewhere"),
      S("textiles", 1, "US duties, though rival exporters in Asia faced higher ones"),
    ],
    episode: {
      label: "US 'Liberation Day' tariffs, Apr 2025",
      from: "2025-04-02",
      to: "2025-04-07",
      note: "Sweeping US tariffs announced on 2 Apr 2025 drove a global crash into 7 Apr; a 90-day pause on 9 Apr reversed most of it. A close but short analogue.",
    },
  },
  // ---------------------------------------------------------------- Market flows
  {
    id: "fpi-exodus",
    section: "flows",
    title: "Foreign investors pull out",
    blurb: "Record FPI selling on rich valuations and a strong dollar",
    story:
      "Foreign investors own a large share of India's biggest companies. When they sell heavily - on rich valuations, a strong dollar, higher US yields or better value elsewhere - the most liquid large caps fall most, the rupee weakens and domestic funds can only partly absorb the supply.",
    effect: "headwind",
    impacts: [
      S("fin", 3, "Most foreign-owned large caps"),
      S("oilgas", 2, "Heavy foreign ownership"),
      S("auto", 2, "Selling and slowing demand"),
      S("fmcg", 2, "Selling and weak urban demand"),
      S("consvc", 2, "Expensive growth names sold"),
      S("power", 2, "Momentum names sold"),
      S("capgoods", 2, "Momentum names sold"),
      S("constmat", 1, "Selling"),
      S("metals", 1, "Selling"),
      S("it", 1, "Weaker rupee helps", "tailwind"),
      S("realty", 2, "Stocks that swing the most are sold first"),
      S("chem", 1, "Richly valued names sold"),
    ],
    episode: {
      label: "FPI selloff, Sep 2024-Feb 2025",
      from: "2024-09-26",
      to: "2025-02-28",
      note: "From the Nifty's record close on 26 Sep 2024, record FPI selling, weak earnings and a strong dollar took it down about 15% by end-February. A close analogue.",
    },
  },
  {
    id: "fpi-return",
    section: "flows",
    title: "Fed pivots and foreign money returns",
    blurb: "US yields fall and FPIs buy India again",
    story:
      "When US inflation cools and the Fed signals cuts, US bond yields fall and the dollar softens. Emerging markets get inflows, and India's large liquid stocks gain first. The rupee firms and rate-sensitive sectors rally; IT gains on hopes that US clients will spend again.",
    effect: "tailwind",
    impacts: [
      S("fin", 3, "Largest foreign-owned stocks gain first"),
      S("auto", 2, "Rate-sensitive"),
      S("power", 2, "Capex plays bought"),
      S("capgoods", 2, "Capex plays bought"),
      S("construction", 2, "Capex plays bought"),
      S("consvc", 2, "Growth names rerate"),
      S("it", 1, "Hopes that US clients spend again"),
      S("constmat", 1, "Rate-sensitive"),
      S("metals", 1, "Weaker dollar lifts metals"),
      S("realty", 2, "Rate-sensitive"),
    ],
    episode: {
      label: "Fed pivot rally, Oct-Dec 2023",
      from: "2023-10-26",
      to: "2023-12-29",
      note: "US yields peaked in October 2023 and the Fed signalled cuts in December; heavy FPI buying took the Nifty up about 15% from 26 Oct. State election wins in early December added to it.",
    },
  },
  // Size scenarios: how mid and small caps trade, so the Nifty 50 never shows them.
  {
    id: "sip-slowdown",
    section: "flows",
    title: "SIP inflows slow",
    blurb: "Monthly mutual fund buying cools after weak returns",
    story:
      "Monthly SIPs into equity mutual funds have become a steady source of buying, and mid and small-cap funds take a large share of it. When returns turn weak, new investors pause or stop their SIPs and some redeem, so that steady bid fades. Mid and small caps feel it most because domestic funds own more of them and fewer of their shares trade each day. Fund houses, registrars and distributors, which earn on assets and flows, see their growth slow.",
    effect: "headwind",
    only: ["nifty500", "niftymidcap150", "niftysmallcap250"],
    impacts: [
      S("fin", 1, "Fund houses, registrars and distributors earn on assets and flows"),
      S("capgoods", 1, "Popular fund holdings lose a steady buyer"),
      S("consvc", 1, "Richly valued growth names lose a steady buyer"),
    ],
    episode: {
      label: "Fund inflows cool, Jan-Feb 2025",
      from: "2024-12-31",
      to: "2025-02-28",
      note: "Monthly SIP inflows slipped from their December 2024 record, and net inflows into equity funds fell by about a quarter in February 2025 from January. Small caps fell through both months, but heavy FPI selling and weak earnings hit at the same time, so flows are only part of the story.",
    },
  },
  {
    id: "smallcap-froth",
    section: "flows",
    title: "Regulator flags small-cap froth",
    blurb: "Warnings and fund curbs cool a small and midcap rally",
    story:
      "When small and midcap stocks run far ahead of their earnings, the market regulator can warn of froth and ask mutual funds to protect their investors: slow the money coming into small and midcap funds, and publish stress tests showing how long it would take to sell their holdings in a rush. Funds cap or pause lump-sum investments and buyers turn cautious. The richly valued stocks that many funds piled into fall hardest, and thinly traded stocks fall furthest because there are few buyers. Companies with steady earnings hold up better.",
    effect: "headwind",
    only: ["nifty500", "niftymidcap150", "niftysmallcap250"],
    impacts: [
      S("capgoods", 3, "Defence, rail and power-equipment names many funds piled into"),
      S("power", 2, "Richly valued power names sold"),
      S("construction", 2, "Rail and project names that ran up most"),
      S("realty", 2, "Stocks that swing the most are sold first"),
      S("fin", 1, "Small-cap fund inflows slow; trading cools"),
      S("chem", 1, "Richly valued specialty names sold"),
      S("consvc", 1, "Richly valued growth names sold"),
      S("fmcg", 1, "Steadier earnings; falls less"),
      S("health", 1, "Steadier earnings; falls less"),
    ],
    episode: {
      label: "Small-cap froth warnings, Feb-Mar 2024",
      from: "2024-02-26",
      to: "2024-03-13",
      note: "On 27 Feb 2024 AMFI, at SEBI's direction, asked fund houses to protect investors in their small and midcap funds, for example by moderating inflows. SEBI's chair spoke of froth in the segment on 11 Mar and small caps fell sharply on 13 Mar; fund houses published their first stress tests on 15 Mar.",
    },
  },
  {
    id: "fno-curbs",
    section: "flows",
    title: "Curbs on retail F&O trading",
    blurb: "Bigger contracts, fewer expiries and a higher trading tax",
    story:
      "Retail trading in futures and options grew very fast, and the regulator found that about nine in ten individual traders lose money. Curbs such as bigger contract sizes, fewer weekly expiries, upfront margins and a higher transaction tax cut the number of trades. Brokers that earn most of their income from options orders feel it first, along with the exchanges and the firms that serve traders. Most other companies feel it only through weaker market sentiment.",
    effect: "headwind",
    only: ["niftymidcap150", "niftysmallcap250"],
    impacts: [S("fin", 1, "Brokers and market firms lose trading income")],
    episode: {
      label: "F&O curbs, Oct-Nov 2024",
      from: "2024-10-01",
      to: "2024-11-19",
      note: "The July 2024 budget raised the transaction tax on futures and options from 1 Oct 2024, and SEBI set out curbs on index derivatives on 1 Oct: bigger contracts and one weekly expiry per exchange from 20 Nov, with upfront premium collection from Feb 2025. Heavy FPI selling hit the whole market in the same weeks, so not every fall is about the curbs.",
    },
  },
  {
    id: "smallcap-correction",
    section: "flows",
    title: "Small caps correct after a long run",
    blurb: "A tax change or a shock ends a small and midcap boom",
    story:
      "After a long run, small and midcap stocks can trade far above what their earnings justify. A trigger - a new tax on gains, a rule change for funds, a fraud or a global selloff - turns buyers into sellers. Thinly traded stocks fall furthest because there are few buyers at any price, and the slide can last months. Companies with heavy debt, weak governance or thin earnings fall most; profitable leaders with steady cash flow tend to recover first.",
    effect: "headwind",
    only: ["nifty500", "niftymidcap150", "niftysmallcap250"],
    impacts: [
      S("realty", 2, "Debt-funded developers whose stocks swing the most"),
      S("capgoods", 2, "Order books priced for strong growth"),
      S("construction", 2, "Contractors with stretched balance sheets"),
      S("metals", 2, "Cyclical stocks that swing the most"),
      S("fin", 2, "Smaller lenders and brokers sold"),
      S("chem", 1, "Richly valued specialty names"),
      S("fmcg", 1, "Steadier earnings; falls less"),
      S("health", 1, "Steadier earnings; falls less"),
    ],
    episode: {
      label: "Small-cap slide, Feb-Mar 2018",
      from: "2018-01-31",
      to: "2018-03-23",
      note: "Small caps had run up most in 2017. The 1 Feb 2018 budget brought back a 10% tax on long-term equity gains above ₹1 lakh from April, a global selloff followed within days, and the PNB fraud surfaced on 14 Feb. The small-cap slide went on through 2018.",
    },
  },
  // ---------------------------------------------------------------- Geopolitics
  {
    id: "border-conflict",
    section: "geopolitics",
    title: "Military conflict with Pakistan",
    blurb: "Cross-border strikes and a short conflict",
    story:
      "A short military conflict raises demand for defence electronics and air defence, while airspace closures and travel cancellations hit airlines. Markets have usually treated such clashes as short-lived; the bigger risks are a long war or oil and rupee spillovers.",
    effect: "headwind",
    impacts: [
      S("capgoods", 3, "Air-defence and radar demand", "tailwind"),
      S("services", 2, "Airspace closures and travel cancellations"),
      S("fin", 1, "Risk-off selling"),
    ],
    episode: {
      label: "Pahalgam to Operation Sindoor, Apr-May 2025",
      from: "2025-04-22",
      to: "2025-05-09",
      note: "From the Pahalgam attack on 22 Apr 2025 through the strikes from 7 May; the Nifty barely moved while defence stocks rallied, and the 10 May ceasefire lifted it sharply.",
    },
  },
  {
    id: "middle-east-war",
    section: "geopolitics",
    title: "War in the Middle East",
    blurb: "Conflict threatens Gulf oil and shipping",
    story:
      "A Gulf war threatens oil supply through the Strait of Hormuz, shipping routes and the remittances and projects India depends on. Crude spikes, the rupee weakens and airlines reroute around closed airspace. Contractors with Gulf projects and port operators with assets in the region are directly exposed; oil producers and defence makers gain.",
    effect: "headwind",
    impacts: [
      S("services", 3, "Fuel costs, closed airspace and shipping risk"),
      S("oilgas", 1, "Higher crude prices", "tailwind"),
      S("construction", 2, "Gulf project execution"),
      S("durables", 2, "Crude-linked paint inputs"),
      S("fin", 1, "Risk-off; inflation delays cuts"),
      S("auto", 1, "Fuel costs"),
      S("capgoods", 1, "Defence demand", "tailwind"),
      S("chem", 1, "Crude-linked feedstock costs rise"),
    ],
    episode: {
      label: "Israel-Iran war, Jun 2025",
      from: "2025-06-12",
      to: "2025-06-23",
      note: "Israel struck Iran on 13 Jun 2025 and the US hit Iranian nuclear sites on 22 Jun; crude spiked then fell after the 24 Jun ceasefire. A short, mild analogue.",
    },
  },
];

/**
 * One index's scenarios: drops those whose `only` leaves it out, applies its story and impact
 * tweaks, keeps the impacts on zones it has and the company notes on stocks it holds (no `stocks`
 * property when none are left), in library order.
 */
export function resolveScenarios(
  slug: IndexSlug,
  zoneIds: ReadonlySet<string>,
  stockKeys: ReadonlySet<string>,
  tweaks: IndexTweaks,
  library: readonly SharedScenario[] = SHARED_SCENARIOS,
  notes: Readonly<Record<string, StockImpact[]>> = STOCK_NOTES,
): Scenario[] {
  const out: Scenario[] = [];
  for (const { only, episode, ...sc } of library) {
    if (only && !only.includes(slug)) continue;
    const overrides = tweaks.impacts?.[sc.id] ?? {};
    const impacts = sc.impacts
      .map((imp) => (overrides[imp.zone] ? { ...imp, ...overrides[imp.zone] } : imp))
      .filter((imp) => zoneIds.has(imp.zone));
    const stocks = (notes[sc.id] ?? []).filter((t) => stockKeys.has(t.key));
    out.push({
      ...sc,
      story: tweaks.story?.[sc.id] ?? sc.story,
      impacts,
      ...(stocks.length ? { stocks } : {}),
      ...(episode ? { episode } : {}),
    });
  }
  return out;
}

/** The shared sections that hold at least one of these scenarios, in library order. */
export function sectionsFor(scenarios: readonly Scenario[]): ScenarioSection[] {
  const used = new Set(scenarios.map((s) => s.section));
  return SHARED_SECTIONS.filter((s) => used.has(s.id));
}
