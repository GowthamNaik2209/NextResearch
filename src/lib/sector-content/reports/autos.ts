import type { SectorReport } from "./types";

export const autos: SectorReport = {
  slug: "autos",
  title: "India Automobiles",
  subtitle: "Two-wheelers, cars, trucks and tractors and the parts, tyre and aftermarket makers behind them - record volumes, squeezed margins",
  asOf: "Dec 2026",

  stance: {
    label: "Positive on volumes, cautious on margins",
    tone: "neutral",
    line: "Lower GST carried car and bike sales to records through 2026, and the festive season set a new high for registrations; metal and rubber costs, higher loan rates and CAFE III decide how much of that reaches profit.",
  },
  keyStats: [
    { label: "Domestic vehicle sales, FY26", value: "2.83 crore", sub: "+10.4%, highest ever; every segment a record (SIAM)" },
    { label: "Festive-season retail, 2026", value: "55.25 lakh", sub: "+2.2% on a GST-boosted 2025; 11 Oct-21 Nov (FADA)" },
    { label: "Passenger-vehicle dispatches, Nov 2026", value: "4.36 lakh", sub: "+5.5%, best November ever; two-wheelers 19.49 lakh, -0.3% (SIAM)" },
    { label: "EV retail, festive season 2026", value: "5.10 lakh", sub: "+52.6%, close to 1 in 10 vehicles sold (FADA)" },
  ],
  thesis: [
    {
      title: "The GST cut reset demand",
      body: "From 22 Sep 2025 small cars, bikes up to 350cc, trucks and buses moved from 28% to 18% GST, tractors to 5% and all parts to 18%. FY26 set records in every segment and 2026 kept going: car registrations rose 17% in Jan-Nov (Vahan) and India crossed 3 crore registrations in a calendar year for the first time by November (FADA).",
    },
    {
      title: "Costs, not demand, are the issue",
      body: "West Asia-linked inflation in aluminium, copper, steel and rubber hit 2026 margins: Maruti's Jul-Sep 2026 profit fell 27% on record volumes and CEAT's margin fell about 4 points. Loan rates are now rising too (repo 6.00% from 4 Dec 2026), and carmakers have announced another round of price rises for January 2027. Makers with pricing power (SUVs, premium bikes, replacement brands) hold up best.",
    },
    {
      title: "The fleet on the road is the steadier earner",
      body: "Tyres, batteries, oils and spares sell to India's growing fleet whatever happens to new sales. Engine parts face electrification over time, while electronics, brakes, steering and bearings stay on every vehicle and gain content.",
    },
  ],

  developments: [
    {
      date: "24 Dec 2026",
      title: "Carmakers line up January price rises",
      body: "Maruti Suzuki (up to ₹30,000 on select models), Hyundai (up to ₹30,000) and Mahindra (up to 3.5%, about 1.5% on average) have all announced price rises for January 2027, citing input and commodity costs (Autocar India, 24 Dec; Cars24, 16 Dec). For Maruti it is the fifth rise of 2026.",
      impact: "neutral",
      tag: "Prices",
    },
    {
      date: "14 Dec 2026",
      title: "November dispatches: cars at a record, bikes flat",
      body: "SIAM: passenger-vehicle dispatches rose 5.5% to 4.36 lakh in November 2026, the best November on record, and three-wheelers rose 17.1% to 84,961, also a November high. Two-wheelers slipped 0.3% to 19.49 lakh against last year's GST-boosted base (SIAM via DD News, 14 Dec).",
      impact: "neutral",
      tag: "Volumes",
    },
    {
      date: "14 Dec 2026",
      title: "India and the US conclude an interim trade deal",
      body: "At the G20 summit in Florida the two governments said they had concluded an interim trade agreement. Reported terms give Indian auto parts a preferential tariff-rate quota and cap the US tariff on eligible Indian goods at 17%, against 25% without a deal. It takes effect only after the final text is signed and both sides complete legal steps, and the final rate depends on a US excess-capacity probe (Khaleej Times; Gulf News, 15 Dec).",
      impact: "pos",
      tag: "Trade",
    },
    {
      date: "7 Dec 2026",
      title: "Record November at dealers; 3 crore crossed for the year",
      body: "FADA: 41.72 lakh vehicles were registered in November 2026, up 21.2% and a monthly record. Two-wheelers rose 28% to 33.85 lakh and cars 10.7% to 4.74 lakh, while tractors fell 39.7% against a high base. Registrations for 2026 passed 3 crore for the first time. Car stock at dealers eased to 41-43 days, still about twice FADA's 21-day guide, and FADA expects a lighter December.",
      impact: "pos",
      tag: "Demand",
    },
    {
      date: "Nov 2026",
      title: "Festive season sets a record; EVs jump 53%",
      body: "FADA: 55.25 lakh vehicles were registered in the 42 days to 21 Nov, up 2.2%. Two-wheelers rose 3.7% and trucks 7.1%, while cars fell 7.2% against last year's GST-boosted base. EVs rose 52.6% to 5.10 lakh, crossing five lakh in a festive season for the first time.",
      impact: "pos",
      tag: "Demand",
    },
    {
      date: "Oct-Nov 2026",
      title: "Jul-Sep 2026 results: volumes up, margins squeezed",
      body: "Maruti sold a record 6.97 lakh vehicles but its standalone profit fell 27% (27 Oct). Bajaj's profit rose 35% on exports, Mahindra's 25% on SUVs (5 Nov), and Hero's rose 41% with a one-time gain; CEAT's margin fell about 4 points on rubber costs.",
      impact: "neutral",
      tag: "Results",
    },
  ],

  overview: {
    narrative: [
      "India sold a record 2.83 crore vehicles in FY26 (SIAM). Two-wheelers are about three-quarters of units; cars and SUVs (46.43 lakh) carry most of the value, with utility vehicles driving growth. Sales stayed strong into FY27: October 2026 was the best October ever for car and bike dispatches, the 2026 festive season set a registration record (FADA), and November car dispatches were the best for that month while two-wheelers slipped 0.3% (SIAM).",
      "The chain runs from the vehicle makers through system suppliers (lighting, brakes, steering, modules, glass), engine and driveline makers (pistons, crankshafts, fuel injection, bearings, axles), to tyres, batteries, oils and the dealers and used-car platforms that serve the fleet on the road.",
      "The open question is margins: metal and rubber inflation linked to the West Asia conflict forced repeated price rises, loan rates are rising again, and CAFE III (from Apr 2027) and safety rules add cost. EVs are growing fast - about 7% of car registrations in November 2026 and 2.2 lakh electric two-wheelers a month (Vahan) - led by the incumbents rather than start-ups.",
    ],
    chart: {
      title: "Domestic passenger-vehicle sales, fiscal years",
      unit: "lakh units",
      source: "SIAM (via Autocar Professional and PTI), FY22-FY26; FY27P is a NextResearch estimate from SIAM dispatches and Vahan registrations to Nov 2026",
      points: [
        { label: "FY22", value: 30.69 },
        { label: "FY23", value: 38.9 },
        { label: "FY24", value: 42.19 },
        { label: "FY25", value: 43.02 },
        { label: "FY26", value: 46.43 },
        { label: "FY27P", value: 53, projected: true },
      ],
    },
    snapshot: [
      { label: "Car registrations, Nov 2026 (Vahan)", value: "4.62 lakh, +10.5%", tone: "pos" },
      { label: "Vehicle exports, Oct 2026 (SIAM)", value: "6.82 lakh, +26.1%", tone: "pos" },
      { label: "Festive-season car retail, 2026 (FADA)", value: "7.49 lakh, -7.2% (high GST base)", tone: "neutral" },
      { label: "E-2W registrations, Nov 2026 (Vahan, via YourStory)", value: "about 2.24 lakh", tone: "pos" },
      { label: "Maruti standalone profit, Jul-Sep 2026", value: "-27% YoY", tone: "neg" },
      { label: "GST on small cars, bikes ≤350cc, trucks", value: "18% since 22 Sep 2025", tone: "pos" },
    ],
  },

  valueChain: [
    { stage: "Vehicle makers", zoneIds: ["two_wheelers", "passenger_vehicles", "commercial_vehicles", "tractors"], margin: "Mid-teens EBITDA at leaders; cyclical in trucks", moat: "high", note: "Brands, dealer networks and scale; leaders hold share for decades." },
    { stage: "Systems & modules", zoneIds: ["body_electricals", "chassis_systems", "modules_interiors"], margin: "10-15% EBITDA", moat: "medium", note: "Platform wins last a model's life; content per vehicle rises with safety and electronics." },
    { stage: "Engine & driveline", zoneIds: ["engine_parts", "emissions_fuel", "driveline"], margin: "12-20% EBITDA at niche leaders", moat: "medium", note: "Precision and technology licences; engine parts face electrification, driveline less so." },
    { stage: "Tyres & replacement", zoneIds: ["tyres", "replacement"], margin: "Swings with rubber, lead and crude", moat: "medium", note: "Brands and dealer reach sell to the whole fleet on the road." },
    { stage: "Dealers & used vehicles", zoneIds: ["dealers"], margin: "Thin on new vehicles; service richer", moat: "low", note: "Makers set dealer terms; used cars and service earn more." },
  ],

  drivers: [
    { title: "Lower GST", metric: "18% on small cars, bikes ≤350cc, trucks", body: "The 22 Sep 2025 cut lowered on-road prices across mass segments; tractors fell to 5% and all parts to 18%." },
    { title: "Exports", metric: "Vehicle exports +26.1% (Oct 2026, SIAM)", body: "Bajaj, TVS, Maruti and Hyundai export to Africa, Latin America and the Middle East; scooter exports rose 80% in Oct 2026. Parts makers ship to the US and Europe, where trade deals are still to take effect." },
    { title: "SUVs and premium mix", metric: "Mahindra SUVs +26% (Jul-Sep 2026)", body: "Buyers trade up to SUVs and premium bikes, raising revenue and parts content per vehicle." },
    { title: "Rural income", metric: "Festive tractor retail +2.2% (FADA, 2026)", body: "Monsoon, crop prices and rural credit drive tractors, entry bikes and small trucks; after FY26's record of about 11.6 lakh tractors, FY27 looks flatter following weak rains." },
  ],
  mix: {
    title: "What India's vehicle buyers bought: domestic sales by segment, FY26",
    source: "SIAM FY26 domestic sales (Apr 2026), via Autocar Professional",
    slices: [
      { label: "Two-wheelers", value: 76.8 },
      { label: "Passenger vehicles", value: 16.4 },
      { label: "Commercial vehicles", value: 3.8 },
      { label: "Three-wheelers", value: 3.0 },
    ],
  },

  pestle: {
    political: [
      { point: "GST 2.0 (22 Sep 2025) cut taxes on mass vehicles, tractors and parts, lifting demand across segments.", impact: "pos" },
      { point: "India and the US concluded an interim trade deal on 14 Dec 2026 with a preferential quota for auto parts, but neither it nor the EU deal (Jan 2026) is in force yet.", impact: "neutral" },
    ],
    economic: [
      { point: "The RBI raised the repo rate to 6.00% on 4 Dec 2026 (from 5.50% in Oct), lifting car and bike loan costs after the cuts that helped FY26.", impact: "neg" },
      { point: "Aluminium, copper, steel and rubber inflation in 2026 squeezed margins and forced price rises.", impact: "neg" },
    ],
    social: [
      { point: "Buyers trade up to SUVs and premium bikes; used-car buying grows fast.", impact: "pos" },
      { point: "Rural demand depends on the monsoon; Mahindra expects a flat FY27 for tractors.", impact: "neg" },
    ],
    technological: [
      { point: "Electric two-wheelers run at about 2.2 lakh registrations a month (Oct-Nov 2026, Vahan), led by TVS, Bajaj, Ather and Hero's Vida.", impact: "pos" },
      { point: "Rare-earth magnet and chip dependence on imports (China's 2025 curbs cut e-scooter output).", impact: "neg" },
    ],
    legal: [
      { point: "CAFE III from 1 Apr 2027 tightens fuel rules each year and allows credit trading.", impact: "neutral" },
      { point: "Proposed ABS on all new two-wheelers would add cost to entry bikes (draft of Jun 2025).", impact: "neutral" },
    ],
    environmental: [
      { point: "CAFE credits favour EVs (3x), strong hybrids (1.6x) and flex-fuel vehicles.", impact: "neutral" },
      { point: "Emission steps for trucks and tractors raise costs and pull buying forward or back.", impact: "neg" },
    ],
  },

  beneficiaries: [
    { key: "mm", tier: "core", why: "SUV leader, half of India's tractors and the top pickup maker - the broadest play on the cycle." },
    { key: "maruti", tier: "core", why: "Largest carmaker and exporter; small cars gain most from 18% GST, margins the watch point." },
    { key: "tvs", tier: "core", why: "Gaining share in scooters, premium bikes and e-scooters, with strong exports." },
    { key: "bajajauto", tier: "core", why: "Largest two-wheeler exporter and three-wheeler leader; record Jul-Sep 2026 quarter." },
    { key: "eichermot", tier: "direct", why: "Royal Enfield's grip on mid-size bikes plus VECV trucks." },
    { key: "tmcv", tier: "direct", why: "India's largest truck and bus maker, now with Iveco in Europe." },
    { key: "unominda", tier: "direct", why: "Content per vehicle rises with LEDs, switches and electronics on every fuel type." },
    { key: "bosch", tier: "direct", why: "Reference supplier for fuel injection and engine electronics as emission rules tighten." },
    { key: "escorts", tier: "indirect", why: "Kubota-backed tractor maker riding farm mechanisation." },
    { key: "exide", tier: "indirect", why: "Replacement batteries for the whole fleet on the road." },
  ],

  companyNews: [
    { key: "maruti", date: "Oct 2026", development: "Jul-Sep 2026 volumes rose 26.5% to a record 6,96,654, but standalone profit fell 26.9% as material costs rose 48% and treasury income fell (27 Oct); November registrations rose 15.4% (Vahan).", impact: "Shows volumes alone don't protect margins when metals spike.", tone: "neg" },
    { key: "mm", date: "Nov 2026", development: "Jul-Sep 2026 consolidated revenue and profit both rose 25% on SUV volumes up 26%, but the tractor margin fell to 17.6% and the FY27 tractor outlook was cut to flat (5 Nov).", impact: "SUVs carry the cycle while farm demand cools.", tone: "pos" },
    { key: "bajajauto", date: "Oct 2026", development: "Record Jul-Sep 2026 standalone revenue; profit rose 35% with exports up 41% (27 Oct).", impact: "Exports are now a second engine for two-wheeler makers.", tone: "pos" },
    { key: "eichermot", date: "Dec 2026", development: "Royal Enfield's November 2026 dispatches rose 10% to 1,10,769 motorcycles (Autocar Professional, 1 Dec).", impact: "Mid-size bikes, taxed at 18% up to 350cc, keep growing after the festive season.", tone: "pos" },
    { key: "tmcv", date: "Nov 2026", development: "Settled the Iveco tender offer on 30 Oct at €14.40 a share and reached 96.25% after the reopened window; a Dutch squeeze-out of the remaining shares is under way.", impact: "India's truck leader becomes a global CV group, with integration and debt to manage.", tone: "neutral" },
    { key: "ceat", date: "Oct 2026", development: "Jul-Sep 2026 revenue rose 26% but the EBITDA margin fell about 4 points to 9.5%; management said a 7-8% price rise is needed.", impact: "Tyre makers are the most exposed to rubber and crude costs.", tone: "neg" },
  ],

  risks: [
    { risk: "Metal and rubber prices stay high and price rises lag", mitigant: "Repeated price increases in 2026; commodity prices tend to revert", severity: "high" },
    { risk: "Weak monsoon and higher loan rates (repo 6.00% from Dec 2026) hit tractors, entry bikes and small trucks", mitigant: "Urban SUV and premium demand; exports; lower GST still in place", severity: "medium" },
    { risk: "CAFE III and safety rules raise costs and shift the mix away from engines", mitigant: "Hybrids, CNG and EV credits; suppliers diversifying into electronics and EV parts", severity: "medium" },
    { risk: "Tariffs and rare-earth curbs disrupt exports and EV output", mitigant: "US and EU trade deals; light rare-earth and ferrite motors", severity: "medium" },
  ],
  outlook: {
    bull: "Commodity prices ease in 2027, the trade deals take effect and the monsoon is normal: volumes grow high single digits in FY28 on top of a strong FY27, margins recover and parts exporters gain US and EU orders.",
    base: "FY27 ends with double-digit growth in cars and bikes on the GST reset, slowing to mid single digits in FY28 as the high base and higher loan rates bite; margins recover slowly as price rises catch up, while tractors stay flat.",
    bear: "Inflation persists, rates keep rising, rains fail and CAFE III costs bite: entry bikes and tractors fall, margins stay squeezed and engine-part makers lose share to EVs faster than expected.",
  },
  reading: [
    { title: "Auto industry hits 7-year peak in FY26 as all segments log record sales", source: "Autocar Professional (SIAM data)", url: "https://www.autocarpro.in/news/auto-industry-hits-7-year-peak-in-fy26-as-all-segments-log-record-sales-132106", year: "2026" },
    { title: "Government notifies CAFE III norms: EVs get 3x credit, credit trading allowed", source: "Autocar Professional", url: "https://www.autocarpro.in/news/government-notifies-cafe-iii-norms-evs-get-3x-credit-credit-trading-allowed-134984", year: "2026" },
    { title: "Maruti Suzuki Q2 net profit drops 27% to Rs 2,415 crore amid input cost inflation", source: "Autocar Professional", url: "https://www.autocarpro.in/news/maruti-suzuki-q2-net-profit-drops-27-percent-to-rs-2415-crore-amid-input-cost-inflation-135496", year: "2026" },
    { title: "Festive 2026 vehicle retail hits record 55.25 lakh units", source: "Autocar Professional (FADA data)", url: "https://www.autocarpro.in/news/festive-2026-vehicle-retail-hits-record-5525-lakh-units-fada-136083", year: "2026" },
    { title: "India PV retail sales rise 10.74% to 4.74 lakh in November: FADA", source: "Autocar Professional (FADA data)", url: "https://www.autocarpro.in/news/india-passenger-vehicle-retail-sales-rise-1074-percent-to-474-lakh-units-in-november-136398", year: "2026" },
  ],
};
