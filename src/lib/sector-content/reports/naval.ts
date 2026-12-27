import type { SectorReport } from "./types";

export const naval: SectorReport = {
  slug: "naval",
  title: "India Naval Shipbuilding",
  subtitle: "A decade-long warship and submarine build-out moving onshore",
  asOf: "Dec 2026",

  stance: {
    label: "Structural tailwind, refill phase",
    tone: "pos",
    line: "Older programmes are delivering and some yard order books have thinned; the ₹53,866 Cr corvette deal starts the refill, while P-75I, P-17B frigates and landing docks decide the next leg. Valuations already price much of it.",
  },
  keyStats: [
    { label: "Next Generation Corvettes, signed", value: "₹53,866 Cr", sub: "8 ships: GRSE 5, Goa Shipyard 3 (MoD, 2 Nov 2026)" },
    { label: "Navy ships commissioned, 2026", value: "10", sub: "to 27 Nov (tracker); INS Amini and 2 diving support craft joined in Dec; target was 19" },
    { label: "P-17B frigates out to bid", value: "7 ships", sub: "RFP 16 Sep 2026; ~US$7.5-8bn (reported)" },
    { label: "Navy fleet goal", value: "175-200 ships", sub: "by ~2035, from ~140 today" },
  ],
  thesis: [
    {
      title: "Orders come in waves",
      body: "Frigates (P-17A), destroyers and ASW craft from the last wave are now being delivered, so some yards' order books have shrunk. The next wave - corvettes (signed), P-17B frigates and landing platform docks (bidding) and P-75I submarines (awaiting Cabinet) - is far larger than what is running off.",
    },
    {
      title: "Competition and indigenisation reshape the yards",
      body: "The corvettes were the first Navy-designed warships awarded by competitive bid, and P-17B is open to several yards. Positive indigenisation lists and 'Buy (Indian-IDDM)' rules push hull steel, sensors, weapons and machinery to domestic suppliers.",
    },
    {
      title: "Execution, not demand, is the constraint",
      body: "Dry-dock capacity, skilled labour and imported propulsion decide delivery pace. Fixed-price contracts expose yards to steel and bought-out costs, as weaker Q2 FY27 margins at Mazagon Dock and Cochin Shipyard showed.",
    },
  ],

  developments: [
    {
      date: "Dec 2026",
      title: "P-75I submarines still await Cabinet approval",
      body: "The Finance Ministry cleared the six-submarine P-75I programme (Mazagon Dock with Germany's TKMS, about ₹70,000-80,000 Cr reported) in late May 2026. Cabinet Committee on Security approval and contract signing had not been reported by 27 Dec 2026, after earlier targets of Mar and Sep 2026 passed; Mazagon Dock hosted TKMS's chief executive in Mumbai in early Dec to review build preparations.",
      impact: "neutral",
      tag: "Submarines",
    },
    {
      date: "18 Dec 2026",
      title: "INS Amini and two diving support craft commissioned",
      body: "The Navy commissioned INS Amini, an anti-submarine shallow-water craft built by GRSE, and the diving support craft DSC A22 at Visakhapatnam on 18 Dec, ten days after DSC A21 was commissioned at Mumbai. Both diving craft were built by Titagarh Rail Systems, a private yard.",
      impact: "pos",
      tag: "Execution",
    },
    {
      date: "23 Nov 2026",
      title: "Sixth Arnala-class ASW corvette delivered",
      body: "The Navy took delivery of Ashank, the sixth Arnala-class anti-submarine shallow-water craft, from GRSE (Baird Maritime). Ten Navy ships had been commissioned in 2026 by 27 Nov, against a goal of 19 for the year.",
      impact: "pos",
      tag: "Execution",
    },
    {
      date: "2 Nov 2026",
      title: "₹53,866 Cr contracts for eight corvettes",
      body: "The MoD signed with GRSE (five ships) and Goa Shipyard (three) for Next Generation Corvettes armed for anti-ship and anti-submarine roles - the first Navy-designed warships whose builders were chosen competitively. The MoD estimates ~532 lakh person-days of work over ten years, mostly at suppliers and MSMEs (Business Today).",
      impact: "pos",
      tag: "Orders",
    },
    {
      date: "Oct 2026",
      title: "Landing platform dock tender issued",
      body: "The Vice Chief of Naval Staff said the Navy issued an RFP to shortlisted Indian yards for four landing platform docks, reported at around ₹80,000 Cr - the largest indigenous warship project since INS Vikrant. Mazagon Dock is teamed with Swan Defence for the bid.",
      impact: "pos",
      tag: "Tenders",
    },
    {
      date: "16 Sep 2026",
      title: "P-17B frigates opened to competitive bids",
      body: "The Navy issued an RFP for seven next-generation P-17B frigates (~US$7.5-8bn, reported) to Category A yards including Mazagon Dock, GRSE, Cochin Shipyard and Goa Shipyard, instead of nominating a builder.",
      impact: "pos",
      tag: "Tenders",
    },
  ],

  overview: {
    narrative: [
      "The Navy has shifted from a buyer's to a builder's navy: nearly all ships on order are being built in India, at four defence PSU yards plus private yards led by L&T. New orders are increasingly won by competitive bid rather than nomination.",
      "Spending is lumpy and long-cycle - a frigate takes 6-8 years from contract to delivery - so revenue tracks contracts signed years earlier. That is why yards delivering the last wave can show shrinking order books just before the next wave is signed.",
      "Gaps remain in gas turbines, submarine AIP, and some weapons and sensors, which are still imported or licence-built; a marine gas turbine was among the Sep 2026 DAC approvals, the next indigenisation target.",
    ],
    chart: {
      title: "India defence production (all segments)",
      unit: "₹ '000 Cr",
      source: "Ministry of Defence / DDP; FY29P is the government target",
      points: [
        { label: "FY20", value: 79 },
        { label: "FY21", value: 85 },
        { label: "FY22", value: 95 },
        { label: "FY23", value: 109 },
        { label: "FY24", value: 127 },
        { label: "FY25", value: 154 },
        { label: "FY26", value: 178 },
        { label: "FY29P", value: 300, projected: true },
      ],
    },
    snapshot: [
      { label: "Defence capital outlay, FY27 BE", value: "₹2.19L Cr", tone: "pos" },
      { label: "Share of capital buys from India", value: "~75%", tone: "pos" },
      { label: "Big programmes in bidding or approval", value: "P-75I, P-17B, 4 LPDs", tone: "pos" },
      { label: "Typical frigate build time", value: "6-8 years", tone: "neutral" },
      { label: "Mazagon Dock order book, 30 Sep 2026", value: "₹16,443 Cr (₹27,415 Cr a year earlier)", tone: "neg" },
      { label: "Gas-turbine propulsion", value: "Mostly imported", tone: "neg" },
    ],
  },

  valueChain: [
    { stage: "Hull steel & special alloys", zoneIds: ["hull"], margin: "10-15% EBITDA", moat: "high", note: "Warship-grade DMR steel and titanium/maraging alloys have few qualified makers." },
    { stage: "Propulsion & machinery", zoneIds: ["propulsion", "components"], margin: "10-15% EBITDA", moat: "medium", note: "Gas turbines still imported; gensets, gearboxes, pumps and HVAC are localising." },
    { stage: "Weapons & ammunition", zoneIds: ["combat"], margin: "15-25% EBITDA", moat: "high", note: "Missiles, torpedoes and explosives sit with a handful of licensed producers." },
    { stage: "Sensors & electronics", zoneIds: ["electronics"], margin: "20-30% EBITDA", moat: "high", note: "Radars, sonars, EW and combat management - the richest profit pool per ship." },
    { stage: "Shipyards & integration", zoneIds: ["shipyard"], margin: "10-20% EBITDA", moat: "high", note: "Few yards can build warships; competitive bidding and bought-out content can squeeze margins on new contracts." },
  ],

  drivers: [
    { title: "Fleet expansion", metric: "175-200 ships", body: "Navy targets a larger fleet by ~2035 to cover the Indian Ocean, replacing ageing frigates, minesweepers and submarines; 19 commissionings were planned for 2026 alone." },
    { title: "Surface-combatant wave", metric: "8 corvettes + 7 frigates", body: "Next Generation Corvettes (signed Nov 2026) and P-17B frigates (bids invited Sep 2026) are the largest surface orders in a decade." },
    { title: "Submarines and amphibious ships", metric: "P-75I + 4 LPDs", body: "Six AIP submarines (about ₹70,000-80,000 Cr, reported) and four landing platform docks (~₹80,000 Cr, reported) are in approval or bidding." },
    { title: "Indigenisation rules", metric: "~75% domestic", body: "A rising share of the capital acquisition budget is earmarked for Indian industry, with positive lists banning imports of many items." },
  ],
  mix: {
    title: "Union defence budget split, FY27 BE",
    source: "Ministry of Defence / Union Budget 2026-27 (1 Feb 2026), via Business Today",
    slices: [
      { label: "Revenue (pay + operations)", value: 46.6 },
      { label: "Capital outlay", value: 28 },
      { label: "Pensions", value: 21.8 },
      { label: "Civil organisations", value: 3.6 },
    ],
  },

  pestle: {
    political: [
      { point: "Indian Ocean security and China's naval build-up keep shipbuilding a bipartisan priority.", impact: "pos" },
      { point: "Large awards hinge on Cabinet decisions that can slip by years (P-75I).", impact: "neg" },
    ],
    economic: [
      { point: "Capital outlay rose 21.8% to ₹2.19L Cr in FY27 BE, giving steady funding for multi-year contracts.", impact: "pos" },
      { point: "Fixed-price contracts expose yards to steel, labour and currency overruns.", impact: "neg" },
    ],
    social: [
      { point: "Shipyards create large skilled-job clusters in Mumbai, Kochi, Kolkata, Goa and Visakhapatnam.", impact: "pos" },
      { point: "Shortage of experienced welders, fitters and naval architects limits ramp-up.", impact: "neg" },
    ],
    technological: [
      { point: "Indigenous radars, sonars and combat systems now ship on new frontline platforms.", impact: "pos" },
      { point: "Gas turbines, AIP and some weapons still depend on foreign partners.", impact: "neg" },
    ],
    legal: [
      { point: "DAP 'Buy (Indian-IDDM)' preference and positive indigenisation lists favour local suppliers.", impact: "pos" },
      { point: "Competitive bidding between DPSU yards replaces nomination, adding price pressure.", impact: "neutral" },
    ],
    environmental: [
      { point: "Navy is trialling cleaner propulsion and greener ship designs.", impact: "neutral" },
      { point: "Coastal yard expansion needs environmental and coastal-zone clearances.", impact: "neutral" },
    ],
  },

  beneficiaries: [
    { key: "mazagondock", tier: "core", why: "Largest warship yard; P-75I lead bidder and in the running for P-17B and landing docks." },
    { key: "grse", tier: "core", why: "Won five Next Generation Corvettes; frigates, ASW craft and survey vessels." },
    { key: "cochinshipyard", tier: "core", why: "Built INS Vikrant; ASW shallow-water craft plus commercial and repair business; P-17B bidder." },
    { key: "bel_naval", tier: "direct", why: "Radars, sonars, EW and combat management systems on almost every new warship." },
    { key: "lt_naval", tier: "direct", why: "Leading private warship builder at Kattupalli; also weapons and systems integration." },
    { key: "bdl", tier: "direct", why: "Naval missiles and the Varunastra heavyweight torpedo." },
    { key: "sail", tier: "indirect", why: "Sole domestic producer of DMR-249 warship-grade steel plate." },
    { key: "midhani", tier: "indirect", why: "Titanium and special alloys for submarine and missile applications." },
    { key: "datapatterns", tier: "indirect", why: "Radar and EW electronics for naval platforms." },
    { key: "astramicrowave", tier: "indirect", why: "RF and T/R modules for naval radar subsystems." },
  ],

  companyNews: [
    { key: "grse", date: "Nov 2026", development: "Signed for five Next Generation Corvettes on 2 Nov (~₹32,000 Cr reported) as lowest bidder; order book was roughly ₹13,000 Cr at 30 Sep (Q2 FY27 call).", impact: "Refills the yard for most of a decade, though revenue from the corvettes ramps mainly from FY29.", tone: "pos" },
    { key: "grse", date: "Nov-Dec 2026", development: "Delivered Ashank, the sixth Arnala-class ASW shallow-water craft, on 23 Nov; INS Amini, delivered on 5 Nov, was commissioned on 18 Dec.", impact: "Steady delivery from the last wave of orders supports near-term revenue.", tone: "pos" },
    { key: "mazagondock", date: "Nov 2026", development: "Q2 FY27 profit fell ~54% on higher provisions; order book ₹16,443 Cr at 30 Sep, down from ₹27,415 Cr a year earlier.", impact: "Shows the run-down between waves; P-75I, P-17B and landing docks are what refill it.", tone: "neg" },
    { key: "mazagondock", date: "2025-26", development: "Selected with TKMS for P-75I in Jan 2025; the Finance Ministry cleared the programme in late May 2026 and Cabinet approval was still pending in late Dec 2026.", impact: "A signed P-75I would anchor the next decade of submarine building at one yard.", tone: "neutral" },
    { key: "cochinshipyard", date: "Nov 2026", development: "Q2 FY27 profit roughly halved as shipbuilding slipped into a loss on steel costs and low-margin bought-out items; ship repair grew ~30%.", impact: "Fixed-price warship work can squeeze margins even when demand is strong.", tone: "neg" },
  ],

  risks: [
    { risk: "Delays in large awards such as P-75I and landing docks", mitigant: "Corvette contract signed; existing books cover several years at some yards", severity: "high" },
    { risk: "Cost overruns on fixed-price and competitively bid contracts", mitigant: "Price-variation clauses and better project controls", severity: "medium" },
    { risk: "Dependence on imported propulsion and weapons", mitigant: "Licence production and indigenous turbine and AIP programmes", severity: "medium" },
    { risk: "Valuations run ahead of execution", mitigant: "Earnings growth from order conversion", severity: "medium" },
  ],
  outlook: {
    bull: "P-75I, P-17B and the landing docks are all signed by FY28, refilling every major yard, with exports adding a second growth stream.",
    base: "Corvettes plus one or two more large awards a year; yard revenues grow ~10-15% a year with margins under pressure from competitive bids.",
    bear: "P-75I and the frigate and dock tenders slip, order books keep running down and fixed-price overruns hit margins.",
  },
  reading: [
    { title: "Indian Navy official site", source: "Indian Navy", url: "https://www.indiannavy.gov.in/" },
    { title: "Ministry of Defence", source: "Government of India", url: "https://www.mod.gov.in/" },
    { title: "Department of Defence Production", source: "Ministry of Defence", url: "https://www.ddpmod.gov.in/" },
    { title: "MoD signs ₹53,866 crore contracts for 8 indigenous warships", source: "Business Today", url: "https://www.businesstoday.in/india/story/big-boost-to-indian-navy-mod-signs-rs-53866-crore-contracts-for-8-indigenous-warships-565138-2026-11-02", year: "2026" },
    { title: "Arms Transfers Database", source: "SIPRI", url: "https://www.sipri.org/databases/armstransfers" },
    { title: "India's ₹80,000 crore submarine push: Project 75I nears final approval", source: "Business Today", url: "https://www.businesstoday.in/india/story/indias-rs80000-crore-submarine-push-project-75i-nears-final-approval-559352-2026-10-03", year: "2026" },
  ],
};
