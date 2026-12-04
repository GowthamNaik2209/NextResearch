# Industrial Machinery (`machinery`) - consultant notes for the lead (Gate 2, 4 Dec 2026)

Files filled: `src/lib/sector-content/sectors/machinery.ts`, `sectors/machinery.extras.ts`, `reports/machinery.ts`,
plus the import and map entry for `machinery` in `reports/index.ts` (next to `consumerbrands`). `muted: true` kept.

Checks (4 Dec 2026, worktree root): `npx tsc --noEmit` (clean), `npm run validate:content` (34 sectors, no
problems), `npx tsx scripts/check-report.ts machinery` (report OK), eslint on the three files (clean). Also ran
figure-claims, exposure, home-sector, coverage, index-coverage and sector-load tests: all pass. One expected
failure outside my files: see "Broad-index generated files" below.

## Shape

- 12 zones exactly as contracted (ids, layers, order, `A.<id>` anchors, displayOrder 1-12). Labels kept, except
  `wear_parts` widened to "Mill liners, grinding media & wear parts".
- 5 domains: `site_mining` (construction_equipment, wear_parts), `flow_power` (pumps_valves, compressors_engines,
  process_plant), `factory` (machine_tools, automation_motors, welding_abrasives), `motion` (bearings,
  gears_transmission), `metal_heat` (forgings_castings, refractories_electrodes).
- 57 supplier keys: **48 listed** (all `co("TICKER", note)`, no typed figures) and **9 unlisted**.
- Every listed ticker checked trading on NSE on 4 Dec 2026 (Yahoo chart API, `.NS`, last bar 4 Dec 2026).
- 4 scenarios, 4 reading links (all opened 4 Dec 2026), 10-slide deck with 5 reading links (all opened).
- Exposure types: all `direct_supplier` except PTC (pumps_valves, indirect/low), Rolex Rings (bearings,
  indirect/medium) and CUMI (refractories, indirect/low). No lenders/enablers placed.
- `integratorHeading: "Machine builders"` on `machine_tools`.

## Zone -> companies

| Zone | Companies |
| --- | --- |
| construction_equipment | ACE (ACE), BEML (BEML), Escorts Kubota (ESCORTS, low), Ajax Engineering (AJAXENGG), Usha Martin (USHAMART), JCB India (unlisted) |
| pumps_valves | KSB (KSB), Kirloskar Brothers (KIRLOSBROS), Shakti Pumps (SHAKTIPUMP), PTC Industries (PTCIL, indirect/low) |
| compressors_engines | Cummins India (CUMMINSIND), Kirloskar Oil Engines (KIRLOSENG), Elgi (ELGIEQUIP), Kirloskar Pneumatic (KIRLPNU), Ingersoll-Rand India (INGERRAND), Atlas Copco India (unlisted) |
| process_plant | Thermax (THERMAX), Triveni Turbine (TRITURBINE), Praj (PRAJIND), ISGEC (ISGEC), GMM Pfaudler (GMMPFAUDLR), INOX India (INOXINDIA, medium) |
| machine_tools | Jyoti CNC (JYOTICNC), LMW (LMW), Ace Micromatic (unlisted), Bharat Fritz Werner (unlisted) |
| automation_motors | Siemens (SIEMENS), ABB India (ABB), CG Power (CGPOWER, medium), Honeywell Automation (HONAUT), Fanuc India (unlisted), WEG India (unlisted) |
| welding_abrasives | Carborundum Universal (CARBORUNIV), Grindwell Norton (GRINDWELL), ESAB India (ESABINDIA), Wendt (WENDT), Sandvik (unlisted) |
| bearings | Timken (TIMKEN), SKF India (Industrial) (SKFINDUS), Schaeffler (SCHAEFFLER, medium), NRB (NRBBEARING, low), Rolex Rings (ROLEXRINGS, indirect) |
| gears_transmission | Elecon (ELECON), Shanthi Gears (SHANTIGEAR), Flender Drives (unlisted) |
| forgings_castings | Bharat Forge (BHARATFORG, medium), PTC Industries (PTCIL), Happy Forgings (HAPPYFORGE), Ramkrishna Forgings (RKFORGE, low), Kirloskar Ferrous (KIRLFER, medium), Rolex Rings (ROLEXRINGS) |
| wear_parts | AIA Engineering (AIAENG), Tega (TEGA), Metso India (unlisted), CUMI (low) |
| refractories_electrodes | RHI Magnesita India (RHIM), Graphite India (GRAPHITE), HEG Ltd (HEGRAPHITE), Vesuvius India (VESUVIUS), IFGL Refractories (IFGLEXPOR), CUMI (indirect/low) |

Multi-zone keys: `cumi` (3 zones), `ptcil` (2), `rolexrings` (2).

## Must-place (10 Nifty 500 names) - all placed

ACE, AIAENG, CARBORUNIV, ELECON, GRAPHITE, HEGRAPHITE, KSB, RHIM, TEGA, USHAMART.

## New tickers needing a company row (`refresh-financials --add`, dry run first)

Not covered by any sector, policy or broad-index file before this (grep of `co("...")`, 4 Dec 2026):

- **GRINDWELL** Grindwell Norton
- **INGERRAND** Ingersoll-Rand (India)
- **LMW** LMW Ltd - NSE symbol is `LMW`; `LAXMIMACH` no longer exists (Screener 404)
- **SHANTIGEAR** Shanthi Gears
- **ESABINDIA** ESAB India
- **HAPPYFORGE** Happy Forgings
- **WENDT** Wendt (India) - thinly traded
- **GMMPFAUDLR** GMM Pfaudler
- **ISGEC** ISGEC Heavy Engineering
- **SKFINDUS** SKF India (Industrial) - listed 5 Dec 2025; under one full FY of standalone history
- **SHAKTIPUMP** Shakti Pumps (added beyond the brief: the listed solar/submersible pump leader)
- **KIRLFER** Kirloskar Ferrous Industries - NSE-listed since 20 Apr 2026 (BSE 500245). Used instead of
  KIRLOSIND, which is the group holding company, not the castings maker
- **VESUVIUS** Vesuvius India
- **IFGLEXPOR** IFGL Refractories
- **AJAXENGG** Ajax Engineering (listed Feb 2025)
- **HEGRAPHITE** HEG Ltd - no row on purpose until its FY27 results (see below); the supplier renders with blank
  figures until then and is kept out of the deck's beneficiaries/news

## Broad-index generated files (outside my files - lead action)

`src/lib/sector-content/indices/broad/constituents.test.ts` "generated files are current" now fails: the Nifty
500 / Smallcap 250 generated records pick up the machinery suppliers (e.g. `hegraphite` gets name/aka from here).
Run `npx tsx scripts/build-index-constituents.ts`, then:
- remove HEGRAPHITE from `NOT_YET_COVERED` / `PENDING_RECORDS` in `indices/broad/new-companies.ts` (machinery now
  covers it), and update `define.test.ts` (line ~47-57) and `constituents.test.ts` (line ~79-82), which assert
  HEGRAPHITE is the only gap. If you'd rather keep HEGRAPHITE as "not yet covered" until it has figures, drop the
  `hegltd` supplier instead.
- Check that the muted sector still counts as coverage there (the generator may skip muted sectors until unmute).

## screenOut candidates (one-off-dominated latest year)

None clear for FY26 (the latest full year). Watch FY27 when it closes:
- **TEGA** - FY27 consolidates Molycop from 1 Jun 2026 plus about ₹258 Cr of one-time acquisition costs in H1;
  revenue jumps about tenfold, so year-on-year figures and P/E are not comparable. Consider screenOut for FY27.
- **CARBORUNIV** - ₹80 Cr exceptional charge in Q2 FY27 to close CUMI Awuko (Germany); consolidated Q2 profit only
  ~₹12 Cr.
- **ACE** - ₹50 Cr exceptional gain in Q2 FY27 from the heavy-cranes slump sale to ACE KATO.
- **GRAPHITE** - ₹22 Cr closure cost for German operations in Q2 FY27; profit also leans on treasury income from
  ~₹3,800 Cr net cash - check whether other income dominates FY26/FY27 profit.
- **HEGRAPHITE** - first reported year will be a part-year after the 1 Sep 2026 demerger.

## News-matcher entries

Generic words to keep out (or weight low): machinery, capital goods, construction equipment, machine tools,
bearings, gearbox, pumps, compressors, refractories, graphite electrode, wire rope, abrasives, castings, forgings,
ICEMA, IMTMA, CIE scheme.

Group / family names (match only with the company word):
- **Kirloskar** - KIRLOSBROS (KBL), KIRLOSENG (KOEL), KIRLPNU (KPCL), KIRLFER (KFIL); not covered: Kirloskar
  Industries (KIRLOSIND), Kirloskar Electric (KECL), Toyota Kirloskar (unlisted, autos).
- **Murugappa** - CARBORUNIV (CUMI), SHANTIGEAR, WENDT, CGPOWER; other Murugappa names (Tube Investments, Coromandel,
  Cholamandalam) live in other sectors.
- **Carborundum** - CUMI; not the US "Carborundum" brand.
- **Saint-Gobain / Norton** - GRINDWELL; "Norton" also hits Norton antivirus and Norton motorcycles.
- **Ingersoll** - INGERRAND; the US parent Ingersoll Rand Inc. (NYSE: IR) and Trane (former Ingersoll-Rand plc) are
  look-alikes.
- **Kalyani** - BHARATFORG; Kalyani Steels and other Kalyani companies are not covered here.
- **Siemens** - SIEMENS vs Siemens Energy India (ENRIN, energy/transmission) and Siemens AG.
- **ABB** - ABB vs Hitachi Energy India (POWERINDIA, formerly ABB Power Products).
- **SKF** - SKFINDUS (industrial, here) vs SKFINDIA (automotive, autos).
- **HEG** - HEGRAPHITE (electrodes, here) vs HEGAM (HEG Advanced Materials, anode, pliacc).
- **Inox** - INOXINDIA vs Inox Wind, Inox Green, Inox Air Products (unlisted), INOX Leisure (merged into PVR).
- **Usha** - USHAMART vs Usha International (appliances, unlisted).
- **Elgi** - ELGIEQUIP vs Elgi Rubber (ELGIRUBCO).
- **KSB** - KSB Ltd vs German parent KSB SE (results in euros).
- **RHI Magnesita** - RHIM vs the London-listed parent's results.
- **ESAB / Vesuvius / Cummins / Timken / Schaeffler / Metso** - Indian subsidiaries vs global parents' news.
- **Tega / Molycop** - Molycop headlines should map to TEGA.

Short names headlines use: ACE, CUMI, KBL, KOEL, KPCL, KFIL, LMW, Lakshmi Machine Works, GIL (Graphite India),
HEG, RHIM, Jyoti CNC, Ajax, Elecon, JCB.

Tickers / names that are ordinary words: **ACE** (require "Action Construction" or "ACE cranes"), **GRAPHITE**
(battery-anode and mining news - require "Graphite India"), **Happy** Forgings, **Shakti** Pumps (Shakti is a
common word and brand), **Ajax** (football club; Ajax Fiori is the old name), **Rolex** Rings (watch brand),
**Vesuvius** (volcano), **Praj**, **Wendt**, **Tega**.

Look-alikes we don't cover: Tata Hitachi, Kirloskar Industries, Electrosteel Castings, Ador Welding, Roto Pumps,
WPIL, Kaeser, Atlas Copco (unlisted, named), Sandvik AB, Metso Oyj, GrafTech (US).

## Suggested benchmark

`niftymanufacturing` (Nifty India Manufacturing via `MAKEINDIA.NS`, already in `benchmarks.ts` with history) -
add `machinery: ["niftymanufacturing"]` to `SECTOR_INDEX`. I did not find a verified BSE Capital Goods (or other capital-goods)
ETF with 1+ year of Yahoo history; if one exists, it would fit better.

## Cross-sector links (same ticker elsewhere)

TIMKEN (autos, railways), SCHAEFFLER (autos, railways), BHARATFORG (aerospace, autos, ev4w, naval, defenceproc,
rareearth, railways), RKFORGE (autos, ev4w, railways), ROLEXRINGS (autos), PTCIL (aerospace, defenceproc),
CUMMINSIND (datacenter, telecom5g), KIRLOSENG (datacenter, naval), KIRLOSBROS (naval), KIRLPNU (naval), ELGIEQUIP
(railways), THERMAX (energy, semiconductors, greenh2, semicon2), TRITURBINE (energy), PRAJIND (fmcg), INOXINDIA
(greenh2), JYOTICNC (ecms), SIEMENS (datacenter, railways, transmission), ABB (datacenter, railways,
transmission), CGPOWER (datacenter, railways, semiconductors, transmission, semicon2), HONAUT (realestate), BEML
(aerospace, defenceproc, railways), ESCORTS (autos), NRBBEARING (railways).

Suggested home sector: machinery for ACE, AIAENG, CARBORUNIV, ELECON, GRAPHITE, HEGRAPHITE, KSB, RHIM, TEGA,
USHAMART, the 15 new tickers, and arguably ELGIEQUIP, KIRLPNU, KIRLOSBROS, TRITURBINE, JYOTICNC, TIMKEN (check
`__fixtures__/homes.json` / home-sector rules).

Strong candidates left out: **SKFINDIA** (now the automotive company; SKFINDUS used instead), **SANSERA**
(auto/aerospace parts), **KIRLOSIND** (holding company; KIRLFER used), **ELECTCAST** (ductile-iron pipes, belongs
with water/pipes, not machinery castings).

## Nifty 500 Capital Goods / Metals names left out (not covered anywhere)

- **JINDALSAW, WELCORP** - line pipes and DI pipes; a pipes/water or oil-and-gas chain, not machinery.
- **GPIL, SARDAEN, NSLNISP, JSL, LLOYDSME** - steel, pellets, ferro-alloys, stainless steel, iron ore: a steel
  sector, not machinery (they are customers of the refractories/electrodes zone).
- **CPPLUS** (Aditya Infotech) - CCTV/security electronics; fits ECMS or consumer electronics.

## Industry figures used (all dated and sourced)

- IIP capital goods +22.5% Oct 2026, +16.2% Apr-Oct; machinery & equipment n.e.c. +23.5% (MoSPI quick estimates,
  30 Nov 2026, via DD News).
- ICEMA FY26: 1,36,995 units (-2%), domestic about -7%, exports about +32%; category split (NBM&CW, 8 May 2026).
  FY23 1,07,779 and FY24 1,35,650 (Business Standard / Construction World). Q2 FY27 domestic 29,289 (+23%), FY27
  forecast 1,26,500-1,33,500 (ICEMA/Crisil via CMV360, 18 Nov 2026). ICRA FY27 +8-10% (28 Sep 2026).
- CIE scheme: ₹11,000 Cr, 8 years from FY27, incentives 13% to 8%, ₹375 Cr testing facility (Cabinet, 25 Nov 2026,
  DD News / Kotak Neo).
- IMTMA FY26: production ₹17,387 Cr (+19%), consumption ₹36,419 Cr (+15%), imports ₹21,628 Cr (+16%) - Business
  Standard, 20 Nov 2026.
- China ~40% of India's machinery and computer imports, FY26 (GTRI via Deccan Chronicle, 28 Apr 2026).
- Crude steel 99.2 Mt Apr-Oct 2026 (+2.6%); finished-steel use +7.5% (Ministry of Steel/JPC via news, Nov 2026).
- GrafTech minimum 30% electrode price rise, 8 Sep 2026 (Business Wire via Steel Market Update / Morningstar).
- Machinery safety QCO rescinded Jan 2026 (MHI; law-firm and trade-press summaries).
- Union capex ₹12.2 lakh crore for FY27 (Budget 2026-27).

## Open questions / caveats

1. **IMTMA figures**: Business Standard's page returns 403 to the fetcher; the numbers are from search snippets of
   that article (consistent across two searches) and an IBEF page gives a different production figure
   (₹16,478 Cr). Worth a manual look before unmute.
2. **QCO date**: sources give 14 or 16 Jan 2026 for the rescission; copy says "January 2026" only.
3. **Company quarter figures** (Q2 FY27) come mostly from results aggregators; where sources disagreed I used the
   figure most sources agree on or wrote "about". Kirloskar Brothers' order jump is left unquantified.
4. **KSB** reports on a calendar year (Q3 2026 = Jul-Sep 2026); copy says so.
5. **HEGRAPHITE** has no figures until FY27 results; decide whether to keep it live with blank figures (see the
   broad-index note above).
6. Unlisted names are deliberately few (JCB India, Atlas Copco, Ace Micromatic, BFW, Fanuc, WEG, Sandvik, Flender,
   Metso). Tata Hitachi left out to keep zones within 6.
7. The 3D author owns anchors; all zones use `A.<id>.pos/side` so moved anchors flow through.
