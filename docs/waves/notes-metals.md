# Steel & Metals (`metals`) - consultant notes for the lead (Gate 2, 5 Dec 2026)

Files filled: `src/lib/sector-content/sectors/metals.ts`, `sectors/metals.extras.ts`, `reports/metals.ts`, plus the
import and map entry for `metals` in `reports/index.ts` (next to `machinery`). `muted: true` kept.

Checks (5 Dec 2026, worktree root): `npx tsc --noEmit` (clean), `npm run validate:content` (35 sectors, no
problems), `npx tsx scripts/check-report.ts metals` (report OK), eslint on the three files plus `reports/index.ts`
(clean). Also ran figure-claims, exposure, home-sector, index-coverage, sector-load and the broad-index
`constituents`/`define` tests: 47 pass, 0 fail. `coverage.test.ts`/`financials.test.ts`: one expected failure,
"every ticker the content names is in the company table", listing exactly the 14 new tickers below (Gate 4).

## Shape

- 12 zones exactly as contracted (ids, layers, order, `A.<id>` anchors, displayOrder 1-12). Labels kept except
  `ferro_alloys` -> "Ferro alloys, manganese & chrome ore" and `coal_coke` -> "Coking coal, met coke & PCI".
- 5 domains: `steel_products` (pipes_tubes, structural_coated), `steelmaking` (integrated_steel, secondary_steel,
  stainless_alloy), `base_metals` (aluminium, zinc_silver, copper), `ferrous_inputs` (iron_ore, ferro_alloys,
  coal_coke), `circular` (recycling).
- 44 supplier keys: **43 listed** (all `co("TICKER", note)`, no typed figures) and **1 unlisted** (AM/NS India).
- Every listed ticker checked trading on NSE (Yahoo chart API `.NS`, last bar 4 Dec 2026 - Friday; 5 Dec is a
  Saturday).
- 4 scenarios, 4 reading links (all opened 5 Dec 2026), 10-slide deck with 5 reading links (all opened).
- Exposure types: mills/smelters are `operator`, miners `owner`, product makers `direct_supplier`; GMDC (bauxite)
  is `indirect_supplier`/low. No enablers.
- `integratorHeading: "Steel makers"` on `integrated_steel`.

## Zone -> companies

| Zone | Companies |
| --- | --- |
| pipes_tubes | Welspun Corp (WELCORP), Jindal Saw (JINDALSAW), Ratnamani (RATNAMANI), Maharashtra Seamless (MAHSEAMLES), Man Industries (MANINDS), Electrosteel Castings (ELECTCAST) |
| structural_coated | APL Apollo (APLAPOLLO), Hi-Tech Pipes (HITECH), JSW Steel (medium), Tata Steel (medium), Gallantt (medium) |
| integrated_steel | Tata Steel (TATASTEEL), JSW Steel (JSWSTEEL), SAIL (SAIL), Jindal Steel (JINDALSTEL), NMDC Steel (NSLNISP), AM/NS India (unlisted) |
| secondary_steel | Shyam Metalics (SHYAMMETL), Godawari Power & Ispat (GPIL), Sarda Energy (SARDAEN), Lloyds Metals (LLOYDSME, medium), Vedanta Iron and Steel (VISL), Gallantt (GALLANTT) |
| stainless_alloy | Jindal Stainless (JSL), Sunflag (SUNFLAG), Mukand (MUKANDLTD), Kalyani Steels (KSL), MIDHANI (medium) |
| aluminium | Vedanta Aluminium Metal (VAML), Hindalco (HINDALCO), NALCO (NATIONALUM), GMDC (GMDCLTD, indirect/low) |
| zinc_silver | Hindustan Zinc (HINDZINC), Vedanta (VEDL, owner), Pondy Oxides (POCL, low) |
| copper | Hindustan Copper (HINDCOPPER), Hindalco (medium), Adani Enterprises (ADANIENT, low), Vedanta (low) |
| iron_ore | NMDC (NMDC), Lloyds Metals, KIOCL (KIOCL), Sandur (SANDUMA, medium), GPIL (medium), VISL (medium) |
| ferro_alloys | MOIL (MOIL), Maithan Alloys (MAITHANALL), IMFA (IMFA), Sandur (medium), Shyam Metalics (medium), Vedanta (FACOR, low) |
| coal_coke | Bharat Coking Coal (BHARATCOAL), Coal India (COALINDIA, medium), Tata Steel (captive coal, low), Sandur (coke, low) |
| recycling | Gravita (GRAVITA), Jain Resource Recycling (JAINREC), Pondy Oxides (POCL), Hindalco (low) |

Multi-zone keys: `tatasteel`, `hindalco`, `vedanta`, `sandur` (3 each); `jswsteel`, `gallantt`, `shyammetalics`,
`gpil`, `lloydsme`, `visl`, `pondyoxides` (2 each).

## Must-place (7 Nifty 500 names) - all placed

JSL (stainless_alloy), LLOYDSME (iron_ore, secondary_steel), NSLNISP (integrated_steel), SARDAEN (secondary_steel),
GPIL (secondary_steel, iron_ore), WELCORP and JINDALSAW (pipes_tubes). Plus BHARATCOAL (coal_coke).

**Follow-up for the lead:** these eight have index-only records in `indices/broad/new-companies.ts`
(`NEW_COMPANIES`: GPIL, JINDALSAW, WELCORP, JSL, LLOYDSME, NSLNISP, SARDAEN, BHARATCOAL). They already have
company rows (the financials test does not list them). When `metals` is unmuted, drop them from `NEW_COMPANIES`,
run `npx tsx scripts/build-index-constituents.ts`, and re-run `constituents.test.ts`/`define.test.ts` (both pass
today, likely because muted sectors are not counted as coverage).

## Vedanta structure (verified)

Demerger effective 1 May 2026; VAML, VISL, VOGL (Vedanta Oil and Gas) and VEDPOWER (Vedanta Power, formerly
Talwandi Sabo Power) all first traded on NSE on 15 Jun 2026 (Yahoo first-trade date). Vedanta Ltd (VEDL) keeps
Hindustan Zinc, copper (Silvassa; Thoothukudi still shut), nickel (Nicomet) and FACOR ferro chrome.
- Placed: VAML (aluminium), VISL (ESL Bokaro steel -> secondary_steel as a mid-size integrated plant; Sesa Goa
  ore -> iron_ore), VEDL (zinc_silver owner, copper, ferro_alloys via FACOR).
- Not placed: **VOGL** (oil and gas) and **VEDPOWER** (merchant power) - not metals. Neither is in the Nifty 500
  csv; they would belong to an energy/oil sector.

## New tickers needing a company row (`refresh-financials --add`, dry run first)

Not covered by any sector, policy or broad-index file before this (grep of `co("...")`, 5 Dec 2026), and exactly
the list `financials.test.ts` reports missing:

- **RATNAMANI** Ratnamani Metals & Tubes - thinly traded
- **MAHSEAMLES** Maharashtra Seamless
- **MANINDS** Man Industries (India)
- **ELECTCAST** Electrosteel Castings
- **HITECH** Hi-Tech Pipes
- **SUNFLAG** Sunflag Iron & Steel
- **MUKANDLTD** Mukand
- **KSL** Kalyani Steels (added beyond the brief: forging-quality alloy steel) - very thin (about 10k shares on 4 Dec)
- **MOIL** MOIL
- **MAITHANALL** Maithan Alloys - thin
- **IMFA** Indian Metals & Ferro Alloys
- **SANDUMA** The Sandur Manganese & Iron Ores - symbol confirmed `SANDUMA` (`SANDUR` does not exist)
- **KIOCL** KIOCL - very small free float
- **POCL** Pondy Oxides & Chemicals

Candidates from the brief left out: **VENUSPIPES** (small stainless-pipe maker; Ratnamani covers the niche better),
**JTLIND** (small structural-tube maker; Hi-Tech chosen as the clearer number two), **JAIBALAJI** (sponge iron/ferro
alloys; secondary_steel already has six stronger integrated names). Others seen and left out: MSTCLTD (scrap
e-auctions, no metal output), PRAKASH, MSPL, GOODLUCK, RAMASTEEL (small/illiquid).

## screenOut candidates (one-off dominated latest year) - check the table rows

- **JSWSTEEL** - realestate's note says FY26 profit is inflated by a one-off gain; check the row.
- **MAITHANALL** - treasury/other income often dominates profit in weak alloy years; check FY26.
- **SUNFLAG, MAHSEAMLES** - large investment books; check whether other income dominates FY26.
- **VAML, VISL, VEDL** - FY26 is pre-demerger; VAML/VISL have no standalone history before Jun 2026 and VEDL's FY26
  includes businesses it no longer owns. Year-on-year figures are not comparable - consider a note/screenOut until
  FY27 closes.
- **KIOCL** - plant shutdowns for lack of ore make single years unrepresentative.
None of the supplier notes states a one-off figure, so add the reason to `financialsNote` when setting screenOut.

## News-matcher entries

Generic words (keep out or weight low): steel, metal, metals, ore, iron, iron ore, pellet, sponge iron, DRI, TMT,
rebar, coil, HRC, stainless, alloy, ferro alloy, manganese, chrome, zinc, lead, silver, copper, aluminium/aluminum,
alumina, bauxite, coking coal, met coke, scrap, pipe, tube, LME, safeguard duty, JPC.

Group / family names (match only with the company word):
- **Tata** - TATASTEEL only here; Tata Motors, TMPV, Tata Power etc. elsewhere. "Tata Steel Nederland/UK" -> TATASTEEL.
- **JSW** - JSWSTEEL here; JSW Energy, JSW Infrastructure (chemicals/ports), JSW Holdings, JSW Cement are separate.
- **Jindal** - five separate companies: JINDALSTEL (Jindal Steel, "JSPL"), JSL (Jindal Stainless), JINDALSAW,
  MAHSEAMLES (D.P. Jindal group), plus JSW (Sajjan Jindal). Also Jindal Poly Film, Jindal Drilling, Jindal
  Worldwide, Jindal Aluminium (unlisted) - not covered.
- **Vedanta** - VEDL, VAML, VISL here; VOGL and VEDPOWER not covered; Vedanta Resources (UK parent) bonds news.
  "BALCO" -> VAML; "ESL Steel", "Sesa Goa" -> VISL; "FACOR", "Nicomet", "Sterlite Copper" -> VEDL.
- **Adani** - ADANIENT (Kutch Copper) low here; many other Adani tickers.
- **Kalyani** - KSL here; BHARATFORG elsewhere.
- **Shyam** - SHYAMMETL; Shyam Steel (unlisted TMT brand) and Shyam Century are look-alikes.
- **Welspun** - WELCORP vs Welspun Living (WELSPUNLIV, consumerbrands), Welspun Enterprises.
- **Lloyds** - LLOYDSME vs Lloyds Engineering Works, Lloyds Enterprises.
- **NMDC** - NMDC vs NMDC Steel (NSLNISP): "NMDC Steel"/"Nagarnar" -> NSLNISP.
- **Coal India** - COALINDIA vs BHARATCOAL ("BCCL"), CMPDI (rareearth) and other subsidiaries.
- **Hindustan** - Hindustan Zinc vs Hindustan Copper vs Hindalco (and Hindustan Unilever, Aeronautics...).
- **Electrosteel** - ELECTCAST vs ESL Steel (formerly Electrosteel Steels, now VISL).

Short names headlines use: SAIL, JSPL, JSL, NALCO, HZL, HCL (also HCL Tech - require "Hindustan Copper"), BCCL,
CIL, MOIL, IMFA, KIOCL, AM/NS, BALCO, Birla Copper, Novelis (-> HINDALCO), Kutch Copper (-> ADANIENT), Tiscon,
Neosteel, Colouron, APL Apollo.

Tickers / names that are ordinary words: **SAIL** (sailing, "set sail" - require "Steel Authority" or "SAIL"
in caps with steel context), **MOIL** ("moil"), **Man** Industries ("man"), **Mukand**, **Sunflag**, **Gallantt**,
**Sandur** (town), **Maithan** (dam/town), **Gravita**, **Ratnamani**, **Hi-Tech** ("hi-tech"), **Pondy**.

Look-alikes we don't cover: AM/NS India and RINL/Vizag Steel (unlisted), Essar, ArcelorMittal SA, Nippon Steel,
POSCO, Tata BlueScope (unlisted), Venus Pipes, JTL Industries, Jai Balaji, MSTC, Prakash Industries, Steel
Exchange, Usha Martin (machinery), Graphite India/HEG (machinery).

## Benchmark

`niftymetal` (Nifty Metal, `^CNXMETAL`) - already wired as `metals: ["niftymetal"]` in `benchmarks.ts`. Nothing to add.

## Cross-sector links (same ticker elsewhere)

TATASTEEL (realestate, greenh2), JSWSTEEL (realestate, transmission, greenh2), SAIL (naval, realestate, greenh2),
JINDALSTEL (realestate), HINDALCO (transmission, ecms, pliacc, rareearth), VEDL (rareearth), VAML (transmission),
VISL (realestate), NATIONALUM (transmission, rareearth), HINDZINC (transmission, rareearth), HINDCOPPER
(transmission, rareearth), NMDC (rareearth), GMDCLTD (rareearth), COALINDIA (rareearth), GRAVITA (rareearth),
JAINREC (rareearth), APLAPOLLO (realestate, solarmodules), SHYAMMETL (realestate), GALLANTT (realestate),
ADANIENT (datacenter, hotels, solarmodules, greenh2, rareearth), MIDHANI (aerospace, naval, defenceproc).
Angles kept apart from rareearth: here the copy is about spreads, LME prices, capacity, captive inputs and debt,
not critical-mineral blocks or lithium.

Suggested home sector: metals for the 8 must-place names, the 14 new tickers, and arguably TATASTEEL, JSWSTEEL,
SAIL, JINDALSTEL, HINDALCO, VAML, VISL, VEDL, NATIONALUM, HINDZINC, HINDCOPPER, NMDC, SHYAMMETL, GALLANTT,
GRAVITA, JAINREC, APLAPOLLO (check `__fixtures__/homes.json` / home-sector rules; the home-sector test passes today
with metals muted).

## Nifty 500 names left out

None of the Nifty 500 "Metals & Mining" names is left out (ADANIENT is placed, low). VOGL and VEDPOWER are not in
the Nifty 500 file and are not metals. Graphite India / HEG stay in machinery.

## Industry figures used (all dated and sourced)

- Crude steel FY22-FY26: 120.3 / 127.2 / 144.3 / 152.2 / 168.4 Mt (Ministry of Steel / JPC tables; FY26 +10.7%).
- Apr-Oct 2026: crude 99.2 Mt (+2.6%; DD News gives 99.1), finished-steel use 99.3 Mt (+7.5%; some reports 99.4),
  imports 4.90 Mt (+28.9%), exports 3.98 Mt; capacity 223 Mt; top-7 capacity 117.4 Mt; HRC ₹77,620/t, TMT
  ₹66,645/t, GP sheet ₹95,365/t, HMS-II scrap ₹42,258/t, NMDC lump ₹5,400 / fines ₹4,500, MOIL lump ₹18,483;
  SAIL Q2 FY27, NMDC Apr-Oct output, MOIL H1, SAIL Durgapur ASP ₹1,714 Cr, 162-grade stainless QCO exemption to
  Mar 2027, 108 green-steel certificates (DD News, 5 Nov 2026, citing JPC/Ministry of Steel).
- Draft National Steel Policy - Vision 2047 (11 Oct 2026, Business Today): 220 Mt capacity, 604 Mt by 2047, 302 kg
  per head (116 kg in FY26), 45 Mt exports, ~67% construction/infra and ~28% autos/engineering/appliances/packaging,
  ~47% secondary capacity in ~2,550 units, ~92% coking coal imported, 2.54 t CO2/t vs 1.92 global, raw materials
  65-70% of cost.
- NSP 2017: 300 Mt by 2030-31.
- Safeguard duty: notified 30 Dec 2025, 12% (21 Apr 2025-20 Apr 2026), 11.5% (to 20 Apr 2027), 11% (to 20 Apr
  2028); stainless, electrical steel, tinplate excluded (SteelOrbis 31 Dec 2025; other reports).
- Met coke: QRs removed 3 Jan 2026; five-year ADD of US$42.95-128.83/t (S&P Global, Jul 2026).
- China Jan-Oct 2026 finished steel exports 95.5 Mt (-2.3%), semis +44.69% (GACC via SteelOrbis/GMK, Nov 2026).
- LME copper record ~US$14,728/t on 8 Sep 2026 (Metal.com/SMM; Caixin 10 Sep).
- Aluminium smelting capacity ~4.3 Mt (industry report, Jun 2026, via SMM/AlCircle).
- Copper concentrate ~85% of supply imported (S&P Global, Aug 2026); Kutch Copper LME registration Jul 2026.
- BCCL IPO: ₹23 OFS by Coal India, ~₹1,071 Cr, listed 19 Jan 2026 (Business Standard; Yahoo first-trade date).
- Company Q2 FY27 figures: Hindalco (company release 6 Nov 2026), VAML (AlCircle 29 Oct 2026), HZL, NALCO, Hindustan
  Copper, JSW, Tata Steel, JSL, Lloyds, Welspun Corp, APL Apollo (results aggregators, Oct-Nov 2026).

## Open questions / caveats

1. **Company quarter figures** come mostly from results aggregators; where they disagreed I used the most-cited
   figure or wrote "about" (e.g. Hindustan Copper profit ₹518-520 Cr; Tata Steel India EBITDA per tonne left out).
2. **Jindal Saw** Q2 FY27 "profit fell about 69%" rests on one SteelOrbis headline - worth a check before unmute.
3. **Sandur's Arjas Steel acquisition (2024)** and **JSL's Indonesian nickel venture** are from memory/single
   sources and stated without figures.
4. **Tata Steel "about 26 Mt" of Indian capacity** is from company statements before 2026; not re-verified.
5. **LME prices in Dec 2026** could not be verified from a dated source, so no current price is quoted - only the
   Sep 2026 copper record.
6. FY26 crude output: 168.4 Mt (Ministry table) vs 170 Mt (Business Today's rounding of the draft policy).
7. Unlisted names are deliberately few (AM/NS only). RINL (Vizag Steel, state-owned) and Tata BlueScope could be
   added if zones are allowed to exceed six.
8. The 3D author owns anchors; all zones use `A.<id>.pos/side` so moved anchors flow through.
