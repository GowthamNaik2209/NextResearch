import type { SectorReport } from "./types";

export const pharma: SectorReport = {
  slug: "pharma",
  title: "India Pharmaceuticals",
  subtitle: "From the US generics peak to brands, biologics and contract chemistry",
  asOf: "Dec 2026",

  stance: {
    label: "Mixed: rotate within",
    tone: "neutral",
    line: "India brands are growing 10-14% in value and contract chemistry is booming, while US generic sales are falling at most large exporters after gRevlimid and a US tariff on generics is due from Aug 2028.",
  },
  keyStats: [
    { label: "Indian pharma market, Nov 2026", value: "₹23,611 Cr", sub: "one month's sales, +10.5% value, +1.2% units (Pharmarack)" },
    { label: "Pharma exports, Apr-Oct 2026", value: "US$18.9bn", sub: "+5.7% year on year (DGCI&S, Nov 2026)" },
    { label: "US share of exports, Apr-Oct 2026", value: "~29.5%", sub: "US shipments down ~2% (DGCI&S); ~34% in FY25" },
    { label: "Pharma exports, FY26", value: "US$31.1bn", sub: "+2.2% on FY25 (Commerce Ministry data via IBEF)" },
  ],
  thesis: [
    {
      title: "The domestic brand franchise is the anchor",
      body: "India's branded market grew 10-14% in value in Sep-Nov 2026 (Pharmarack), led by diabetes, heart and vitamin medicines, though unit volumes rose only 1-3%. The large companies' India businesses grew 12-17% in the Sep 2026 quarter, with no US-style price erosion.",
    },
    {
      title: "US generics: past the peak, on a tariff clock",
      body: "With gRevlimid gone, North America sales fell 19-29% at Cipla and Dr Reddy's and 8% at Sun in the Sep 2026 quarter; Zydus grew on new launches. Generics stay tariff-free until Aug 2028, then face 100% (200% from Aug 2029) unless made in the US, so complex products and US plants decide who keeps US profits.",
    },
    {
      title: "Chemistry and outsourcing are re-rating",
      body: "BIOSECURE, China+1 and GLP-1/peptide demand pull innovator work to Indian CDMOs - Divi's revenue rose about 35% in the Sep 2026 quarter, led by custom synthesis - while PLI plants chip at China dependence in KSMs.",
    },
  ],

  developments: [
    {
      date: "Dec 2026",
      title: "Indian market grows 10.5% in November",
      body: "Pharmarack data (via BioSpectrum, 17 Dec) showed November sales of ₹23,611 Cr, up 10.5% in value with units up 1.2%, after 12.2% in October. Vitamins (+14.7%), diabetes (+14.1%) and heart drugs (+13.2%) grew fastest; anti-infectives (+6.4%), respiratory (+4.9%) and cancer medicines (+4.9%) lagged.",
      impact: "pos",
      tag: "Demand",
    },
    {
      date: "Dec 2026",
      title: "India-US interim trade pact keeps generics tariff-free",
      body: "On 14 Dec India and the US announced that talks on an interim trade agreement were substantially concluded. India's Commerce Ministry said the US will keep tariff-free access for current exports of generic medicines and pharmaceutical ingredients. Reports differ on whether the final text is signed, and it is not yet clear how it treats the generics tariff the US President set out in Jul 2026 for Aug 2028.",
      impact: "pos",
      tag: "Trade",
    },
    {
      date: "Nov 2026",
      title: "USFDA warning letter for Alkem's Daman plant",
      body: "The USFDA issued a warning letter dated 18 Nov 2026 to Alkem's Daman unit, inspected in Apr-May 2026 and classified OAI; the company says US supply continues. Another Indian sterile eye-drop maker got a letter the same month (GMP-Compliance, 26 Nov).",
      impact: "neg",
      tag: "USFDA",
    },
    {
      date: "Nov 2026",
      title: "Exports up 5.7% in Apr-Oct, but US shipments dip",
      body: "Pharma exports reached US$18.9bn in Apr-Oct 2026, up 5.7%, with October up 10.6% (DGCI&S data via ETPharma, 27 Nov). Exports to the US fell about 2% and their share slipped to about 29.5%; Europe grew about 10% in the first half (Pharmexcil).",
      impact: "neutral",
      tag: "Exports",
    },
    {
      date: "Oct-Nov 2026",
      title: "Sep-quarter results: India up, US down",
      body: "North America generics fell 29% at Dr Reddy's and 19% at Cipla as lenalidomide (gRevlimid) sales ended, and 8% at Sun; Zydus grew about 21% on launches. India businesses grew 12-17% and margins narrowed at most US-heavy makers (company results).",
      impact: "neutral",
      tag: "Results",
    },
    {
      date: "Sep 2026",
      title: "India eligible for a zero US rate on some specialty drugs",
      body: "On 23 Sep 2026 the US Commerce Department listed India among 20 countries eligible for a zero Section 232 tariff on specified specialty and orphan drugs. Generics remain outside the 100% patented-drug tariff and the 10% Section 301 duty; the India-US trade deal was still unsigned in late Nov.",
      impact: "pos",
      tag: "Trade",
    },
  ],

  overview: {
    narrative: [
      "India is the world's largest supplier of generic medicines by volume and runs a ~₹2.4L Cr domestic market (Pharmarack, CY2025) that sold about ₹24,000 Cr a month in late 2026. About half of the industry's revenue comes from exports of US$31bn a year, close to a third of which go to the US.",
      "Profit pools differ sharply by layer: branded domestic formulations and specialty earn the highest returns, US generics are large but deflationary, and APIs/KSMs swing with Chinese pricing.",
      "The next leg is about moving up the value chain - complex generics, biosimilars, peptides, CDMO and novel drugs - while managing USFDA compliance, the 2028 US generics tariff and China input dependence. In 2026 export growth slowed to mid-single digits as US sales fell, while India and Europe carried growth.",
    ],
    chart: {
      title: "India pharmaceutical exports",
      unit: "US$ bn",
      source: "Pharmexcil / DGCI&S; FY26 US$31.12bn per Commerce Ministry data via IBEF (2026); Apr-Oct FY27 US$18.9bn, +5.7% (DGCI&S via ETPharma, Nov 2026)",
      points: [
        { label: "FY20", value: 20.6 },
        { label: "FY21", value: 24.4 },
        { label: "FY22", value: 24.6 },
        { label: "FY23", value: 25.4 },
        { label: "FY24", value: 27.9 },
        { label: "FY25", value: 30.5 },
        { label: "FY26", value: 31.1 },
      ],
    },
    snapshot: [
      { label: "IPM size, CY2025 (Pharmarack)", value: "₹2.41L Cr", tone: "pos" },
      { label: "IPM growth, Nov 2026 (Pharmarack)", value: "+10.5% value, +1.2% units", tone: "pos" },
      { label: "China share of imports, many critical APIs", value: "70%+ (PIB, FY25)", tone: "neg" },
      { label: "PLI bulk-drug scheme outlay", value: "₹6,940 Cr; 48 projects", tone: "pos" },
      { label: "US tariff on generics", value: "0% until Aug 2028, then 100%; 200% from Aug 2029", tone: "neg" },
      { label: "Exports to the US, Apr-Oct 2026 (DGCI&S)", value: "down ~2%; ~29.5% of exports", tone: "neg" },
    ],
  },

  valueChain: [
    { stage: "KSMs & intermediates", zoneIds: ["ksm"], margin: "10-20% EBITDA", moat: "low", note: "Commodity chemistry where China sets prices; PLI incentives help import substitution." },
    { stage: "APIs", zoneIds: ["api"], margin: "12-40% EBITDA", moat: "medium", note: "Commodity APIs earn low teens; niche, peptide and complex APIs (Divi's) earn 30%+." },
    { stage: "CDMO & contract research", zoneIds: ["cdmo"], margin: "25-40% EBITDA", moat: "high", note: "Long qualification cycles and sticky commercial supply; lumpy validation revenue." },
    { stage: "Generics, injectables & inputs", zoneIds: ["generics", "injectables", "packaging"], margin: "15-30% EBITDA", moat: "low", note: "US price erosion of 5-10% a year; profits sit in complex and limited-competition products." },
    { stage: "Specialty & biologics", zoneIds: ["specialty", "biologics"], margin: "25-40%+ once scaled", moat: "high", note: "Innovator-like pricing but heavy R&D and launch spend; few Indian players at scale." },
    { stage: "India brands & distribution", zoneIds: ["domestic", "distribution"], margin: "25-35% brands; 3-9% retail", moat: "high", note: "Field force and doctor loyalty protect brands; distribution is a thin-margin scale game." },
  ],

  drivers: [
    { title: "Chronic disease in India", metric: "10-14% IPM value growth, Sep-Nov 2026", body: "Diabetes, heart and vitamin therapies grew 13-15% in November (Pharmarack); insurance and diagnosis rates are rising from a low base, though unit volumes grow only 1-3%." },
    { title: "Patent cliffs", metric: "Semaglutide + biologics", body: "GLP-1 generics (India, Canada, Brazil from 2026) and large biologic expiries this decade feed generics, biosimilars and peptide APIs." },
    { title: "China+1 and BIOSECURE", metric: "~US$700m a year", body: "Jefferies' estimate of incremental Indian CRDMO revenue from the shift away from Chinese vendors; peptides and small molecules benefit most." },
    { title: "US onshoring", metric: "~US$19bn pledged (May 2026)", body: "The Aug 2028 generics tariff is pushing Indian companies to buy or build US plants (Sun-Organon, Cipla's New York site), changing where generic profits are booked." },
  ],
  mix: {
    title: "Indian pharma market by therapy, Oct 2026 (share of value)",
    source: "Pharmarack, via BioSpectrum (14 Nov 2026)",
    slices: [
      { label: "Cardiac", value: 13.8 },
      { label: "Anti-infectives", value: 11.6 },
      { label: "Gastrointestinal", value: 11.5 },
      { label: "Anti-diabetic", value: 9.6 },
      { label: "All other therapies", value: 53.5 },
    ],
  },

  pestle: {
    political: [
      { point: "Strong policy support: PLI for bulk drugs and formulations, Biopharma SHAKTI and PRIP research incentives.", impact: "pos" },
      { point: "US tariff policy (the Aug 2028 generic tariff clock; an interim trade pact whose final text is awaited) puts India's largest export market at political risk.", impact: "neg" },
    ],
    economic: [
      { point: "Domestic market grew 10-14% in value in Sep-Nov 2026, with high returns on capital and low leverage for most leaders.", impact: "pos" },
      { point: "US generic price erosion and the end of gRevlimid cut US sales at most large exporters in the Sep 2026 quarter.", impact: "neg" },
    ],
    social: [
      { point: "Rising chronic-disease burden, ageing and wider insurance lift long-term medicine demand.", impact: "pos" },
      { point: "Affordability pressure keeps drug prices politically sensitive (NLEM, Jan Aushadhi).", impact: "neutral" },
    ],
    technological: [
      { point: "Capability shift into complex generics, biosimilars, peptides, ADCs and novel antibiotics (Zaynich).", impact: "pos" },
      { point: "Biosimilar and complex-generic development is costly and slow, favouring scale players.", impact: "neutral" },
    ],
    legal: [
      { point: "USFDA OAIs and warning letters (Alkem's Daman plant, Nov 2026) can freeze approvals from a plant for years.", impact: "neg" },
      { point: "Price control under DPCO 2013 and NPPA ceiling prices cap returns on essential drugs.", impact: "neg" },
    ],
    environmental: [
      { point: "Chemistry clusters face tighter effluent and process-safety scrutiny after the Sigachi explosion (Jun 2025).", impact: "neg" },
      { point: "Customers increasingly demand green chemistry and solvent recovery from API and CDMO suppliers.", impact: "neutral" },
    ],
  },

  beneficiaries: [
    { key: "sunPharma", tier: "core", why: "No. 1 in India plus the largest Indian specialty franchise; Organon adds scale in women's health and biosimilars." },
    { key: "divis", tier: "core", why: "Custom synthesis and peptides make it the purest listed play on China+1 and GLP-1 chemistry." },
    { key: "torrent", tier: "core", why: "Chronic-heavy India brands, enlarged by J B Chemicals (merged Jul 2026); little US exposure." },
    { key: "mankind", tier: "direct", why: "Domestic-only volume leader; insulated from US pricing and tariffs." },
    { key: "lupin", tier: "direct", why: "Strongest US complex-generics turnaround (inhalation, limited-competition launches) with growing India business." },
    { key: "zydus", tier: "direct", why: "Balanced US, India and consumer mix with an in-house NCE pipeline." },
    { key: "saiLife", tier: "direct", why: "Small-molecule CRDMO positioned for BIOSECURE-driven vendor shifts." },
    { key: "gland", tier: "direct", why: "Pure-play sterile injectables and fill-finish, where US shortages and GLP-1 demand concentrate." },
    { key: "biocon", tier: "indirect", why: "Broadest listed biosimilar portfolio; leverage limits near-term earnings." },
    { key: "medplus", tier: "indirect", why: "Organised pharmacy and private-label generics gain share from unorganised chemists." },
  ],

  companyNews: [
    { key: "alkem", date: "Nov 2026", development: "Received a USFDA warning letter dated 18 Nov 2026 for its Daman plant, classified OAI after an Apr-May inspection; the company says US supply continues (Medical Dialogues, 20 Nov).", impact: "Plant compliance remains the sector's recurring weak spot, now beyond sterile units.", tone: "neg" },
    { key: "divis", date: "Nov 2026", development: "Q2 FY27 revenue rose about 35% and EBITDA about 76%, with custom synthesis about 62% of first-half sales (company results, 7 Nov).", impact: "Evidence that big-pharma outsourcing to Indian chemistry keeps accelerating.", tone: "pos" },
    { key: "zydus", date: "Nov 2026", development: "Q2 FY27 North America sales rose about 21% in dollars, helped by launches including the first US generic riociguat in Oct 2026; EBITDA margin fell to about 24% (company results).", impact: "Limited-competition launches can still grow US sales after the gRevlimid years.", tone: "pos" },
    { key: "sunPharma", date: "Oct 2026", development: "Q2 FY27 US formulation sales fell about 8% while India sales rose about 17%; results carried exceptional costs including the pending Organon deal, agreed in Apr 2026 (company results, 30 Oct).", impact: "Even the largest specialty franchise leans on India while US generics shrink.", tone: "neutral" },
    { key: "drReddy", date: "Oct 2026", development: "Q2 FY27 North America generics fell about 29% as lenalidomide sales ended; excluding it the US base grew about 12% against a US generics market up about 2% (company call, 24 Oct).", impact: "Marks the end of the gRevlimid windfall that lifted US earnings in FY24-FY26.", tone: "neg" },
    { key: "cipla", date: "Oct 2026", development: "Q2 FY27 North America sales fell about 19% on the gRevlimid decline while India grew about 12%; it still targets a US$1bn North America run-rate by end-FY27 (company results, 27 Oct).", impact: "Shows how much of the US-generics drop is one product, and how India cushions it.", tone: "neg" },
  ],

  risks: [
    { risk: "US tariffs on India-made generics from Aug 2028", mitigant: "Interim India-US trade pact (Dec 2026) keeps current generic exports tariff-free; US plant acquisitions; shift to complex and branded markets", severity: "high" },
    { risk: "USFDA OAIs, warning letters and import alerts", mitigant: "Quality investments, site redundancy and product transfers to compliant plants", severity: "high" },
    { risk: "China dependence for KSMs and intermediates", mitigant: "PLI bulk-drug plants, backward integration, dual sourcing", severity: "medium" },
    { risk: "Price control and price wars in India (NLEM, semaglutide-style launches)", mitigant: "Chronic, non-scheduled brands and new launches outside the price list", severity: "medium" },
  ],
  outlook: {
    bull: "The India-US trade deal gives generics a durable tariff carve-out, BIOSECURE moves a large share of Western outsourcing to India, and India brands compound at 12%+ with semaglutide expanding the market.",
    base: "India brands grow 10-12%, CDMO and specialty grow mid-teens, while US generics earnings reset lower after gRevlimid and companies spend on US capacity ahead of 2028; exports grow mid-single digits.",
    bear: "100%+ US generic tariffs take effect without relief, a wave of USFDA actions hits sterile plants, and Chinese price cuts squeeze API and KSM margins.",
  },
  reading: [
    { title: "Healing the world: a roadmap for making India a global pharma exports hub", source: "IPA and Bain & Company", url: "https://www.ipa-india.org/sites/default/files/2025-07/bain_report-healing_the_world_a_roadmap_for_making_india_a_global_pharma_exports_hub.pdf" },
    { title: "The US-India medicine partnership", source: "IQVIA for IPA", url: "https://www.ipa-india.org/sites/default/files/2025-07/IQVIA-US-India-Medicine-Partnership.pdf" },
    { title: "Indian pharmaceutical industry: the way forward", source: "Indian Pharmaceutical Alliance", url: "https://www.ipa-india.org/sites/default/files/2025-07/Indian-pharmaceutical-industry-way-forward.pdf" },
    { title: "Annual reports", source: "Department of Pharmaceuticals", url: "https://pharma-dept.gov.in/annual-report" },
    { title: "Pharmaceutical industry in India", source: "IBEF", url: "https://www.ibef.org/industry/pharmaceutical-india" },
  ],
};
