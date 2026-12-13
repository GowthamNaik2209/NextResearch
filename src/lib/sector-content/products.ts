// @ts-nocheck
// The registry of every sector and policy, assembled from one module per sector
// (./sectors/<slug>.ts: zones, suppliers, camera views, build hook; geometry in ./models/<slug>.ts),
// plus the curated NEWS. Server code reads it through ./index.ts (getSector, listSectors...);
// prisma/extract-source-data.ts reads it directly. The browser explorer never imports this file:
// it loads its one sector through ./sectors/load.ts, so a page downloads only its own sector.
// Order here is the site's sector order (and the tie-break for a company's home sector).
//
// Deliberately NOT typed strictly: authored 3D-scene content ported from the original NextResearch
// artifact (materials, meshes, camera rigs), kept portable rather than retyped. No company
// figures live in the content: a supplier's `f` is co(ticker, sectorNote) (./sectors/shared.ts), a
// placeholder that src/lib/financials/store.ts fills from the company table in the database. Add
// or refresh a company's figures with scripts/refresh-financials.ts, never in these files.
// NEWS here is unused by the app (curated headlines are read from
// prisma/seed-source/news.json by ./insights.ts) and kept for the extract script.
import nifty50 from "./sectors/nifty50";
import nifty500 from "./sectors/nifty500";
import niftymidcap150 from "./sectors/niftymidcap150";
import niftysmallcap250 from "./sectors/niftysmallcap250";
import ev4w from "./sectors/ev4w";
import semiconductors from "./sectors/semiconductors";
import datacenter from "./sectors/datacenter";
import railways from "./sectors/railways";
import naval from "./sectors/naval";
import aerospace from "./sectors/aerospace";
import telecom5g from "./sectors/telecom5g";
import solarmodules from "./sectors/solarmodules";
import energy from "./sectors/energy";
import realestate from "./sectors/realestate";
import pharma from "./sectors/pharma";
import hospitals from "./sectors/hospitals";
import capmarkets from "./sectors/capmarkets";
import transmission from "./sectors/transmission";
import consumerinternet from "./sectors/consumerinternet";
import banks from "./sectors/banks";
import insurance from "./sectors/insurance";
import hotels from "./sectors/hotels";
import itservices from "./sectors/itservices";
import autos from "./sectors/autos";
import chemicals from "./sectors/chemicals";
import fmcg from "./sectors/fmcg";
import consumerbrands from "./sectors/consumerbrands";
import machinery from "./sectors/machinery";
import metals from "./sectors/metals";
import semicon2 from "./sectors/semicon2";
import rareearth from "./sectors/rareearth";
import defenceproc from "./sectors/defenceproc";
import ecms from "./sectors/ecms";
import pliacc from "./sectors/pliacc";
import greenh2 from "./sectors/greenh2";
import { ASOF, SRC } from "./sectors/shared";

 // ======================================================================
 // NEWS COVERAGE
 // Curated: 2-3 dated headlines with source + link for a set of flagship listed
 // names, keyed by ticker (f.ticker). Read by the site from news.json (see the
 // header); the live news feed (src/lib/live/news.ts) covers every other company.
 // ======================================================================
 // When these headlines were last curated - deliberately separate from ASOF (the
 // date of the authored supplier text), as the two are refreshed independently.
 var NEWS_ASOF = "13 Dec 2026";
 var NEWS = {
 "M&M": {items:[
 {date:"6 Nov 2026", headline:"Board approves up to Rs 1,450 crore investment in SML Mahindra rights issue", source:"Autocar Professional", url:"https://www.autocarpro.in/news/mahindra-approves-up-to-rs-1450-crore-investment-in-sml-mahindra-rights-issue-135804"},
 {date:"5 Nov 2026", headline:"Q2 FY27 consolidated net profit up 25% to Rs 4,588 crore; revenue up 25% to Rs 57,553 crore", source:"Mahindra press release", url:"https://www.mahindra.com/news-room/press-release/en/m-and-m-results-q2-F27"},
 {date:"29 Jul 2026", headline:"Truck and bus business to move to SML Mahindra in Rs 525 crore cash deal", source:"Business Today", url:"https://www.businesstoday.in/amp/auto/story/mahindra-merges-truck-bus-businesses-under-sml-mahindra-in-rs525-crore-deal-546038-2026-07-29"}
 ]},
 MOTHERSON: {items:[
 {date:"11 Dec 2026", headline:"Completes acquisition of 64.76% stake in China's Shenzhen Autocruis, a camera systems maker", source:"Autocar Professional", url:"https://www.autocarpro.in/news/motherson-completes-6476-percent-stake-acquisition-in-chinas-autocruis-136522"},
 {date:"5 Nov 2026", headline:"Q2 FY27 net profit up 44% to Rs 1,218 crore; revenue up 27% to Rs 38,280 crore", source:"Autocar Professional", url:"https://www.autocarpro.in/news/samvardhana-motherson-q2-fy27-net-profit-rises-44-percent-as-revenue-grows-27-percent-135756"},
 {date:"21 Sep 2026", headline:"Arm to acquire 50.1% of defence connector maker Rotary Connectors at Rs 500 crore enterprise value", source:"Autocar Professional", url:"https://www.autocarpro.in/news/motherson-arm-acquires-501-percent-stake-in-rotary-connectors-134811"}
 ]},
 TMPV: {items:[
 {date:"27 Nov 2026", headline:"S&P cuts rating to BBB- from BBB; JLR lowered to BB+", source:"Autocar Professional", url:"https://www.autocarpro.in/news/sp-downgrades-tata-motors-pv-jlr-credit-ratings-on-weaker-performance-136195"},
 {date:"13 Nov 2026", headline:"Q2 FY27 net loss of Rs 5,451 crore on JLR restructuring and impairment charges; revenue up 34% to Rs 96,920 crore", source:"Autocar Professional", url:"https://www.autocarpro.in/news/tata-motors-pv-posts-rs-5451-cr-q2-loss-as-restructuring-costs-impairments-mount-135904"},
 {date:"1 Oct 2026", headline:"Q2 FY27 sales up 40% to 2,01,723 units; EV sales nearly double", source:"Free Press Journal", url:"https://www.freepressjournal.in/business/tata-motors-pv-sales-jump-40-to-201-lakh-units-in-q2-fy27-ev-sales-nearly-double"}
 ]},
 BHARATFORG: {items:[
 {date:"8 Dec 2026", headline:"Arm Kalyani Mobility sells entire Harbinger Motors stake for USD 16.78 million", source:"Autocar Professional", url:"https://www.autocarpro.in/news/bharat-forge-subsidiary-sells-stake-in-harbinger-motors-for-$1678-million-136455"},
 {date:"5 Nov 2026", headline:"Q2 FY27 consolidated net profit down 7% to Rs 279 crore; revenue up 21% to Rs 4,870 crore", source:"Autocar Professional", url:"https://www.autocarpro.in/news/bharat-forge-q2-net-profit-falls-7-percent-as-expenses-outpace-revenue-135750"},
 {date:"22 Sep 2026", headline:"Raises Rs 2,000 crore through QIP at Rs 1,890 a share", source:"Autocar Professional", url:"https://www.autocarpro.in/news/bharat-forge-raises-rs-2000-crore-through-qip-allots-106-crore-shares-134865"}
 ]},
 UNOMINDA: {items:[
 {date:"5 Nov 2026", headline:"Q2 FY27 net profit up 37% to Rs 441 crore; revenue up 38% to Rs 6,655 crore", source:"Autocar Professional", url:"https://www.autocarpro.in/news/uno-minda-q2-net-profit-rises-366-percent-to-rs-441-crore-revenue-up-382-percent-135746"},
 {date:"15 Sep 2026", headline:"Board approves about Rs 1,415 crore capex, including Rs 510 crore Hosur aluminium casting plant", source:"Free Press Journal", url:"https://www.freepressjournal.in/business/uno-minda-lines-up-1415-crore-expansion-hosur-and-kharkhoda-capacity-set-to-rise"},
 {date:"4 Aug 2026", headline:"Q1 FY27 net profit up 2% to Rs 316 crore; revenue up 24% to Rs 5,557 crore", source:"Free Press Journal", url:"https://www.freepressjournal.in/business/uno-mindas-q1-fy27-net-profit-rises-to-31551-crore-revenue-hits-555685-crore"}
 ]},
 CGPOWER: {items:[
 {date:"23 Oct 2026", headline:"Q2 FY27 revenue up 30% to Rs 3,802 crore; order intake up 90% to Rs 8,016 crore", source:"CNBC-TV18 via TradingView", url:"https://www.tradingview.com/news/cnbctv:ac79a644f094b:0/"},
 {date:"4 Jul 2026", headline:"CG Semi's Sanand chip packaging plant starts commercial production", source:"Business Today", url:"https://www.businesstoday.in/india/story/cg-semi-plant-is-further-proof-that-the-semicon-india-program-is-gaining-momentum-pm-modi-541084-2026-07-06"},
 {date:"19 Jan 2026", headline:"Secures largest-ever Rs 900 crore order for a US data-center project (Tallgrass)", source:"India Infoline", url:"https://www.indiainfoline.com/news/companies/cg-power-secures-largest-ever-900-crore-order-for-project-in-the-us"}
 ]},
 DIXON: {items:[
 {date:"30 Oct 2026", headline:"Q2 FY27 revenue up 47% to Rs 21,794 crore; net profit down 45% to Rs 411 crore", source:"Free Press Journal", url:"https://www.freepressjournal.in/business/dixon-technologies-q2-fy27-profit-falls-45-to-411-crore-revenue-jumps-47-to-21794-crore"},
 {date:"10 Jul 2026", headline:"Govt clears Vivo JV; Dixon to hold 51%, JV agreements signed", source:"Business Today", url:"https://www.businesstoday.in/markets/stocks/story/dixon-technologies-stock-in-focus-on-jv-update-with-vivo-india-542145-2026-07-10"}
 ]},
 SRF: {items:[
 {date:"21 Oct 2026", headline:"Q2 FY27 profit up 31% to Rs 509 crore on 35% revenue growth; Rs 600 crore battery foil plant approved", source:"Indian Chemical News", url:"https://www.indianchemicalnews.com/chemical/lite/srf-q2-profit-jumps-31-to-rs-509-crore-revenue-35-32367"},
 {date:"22 Jul 2026", headline:"Q1 FY27 profit up 76% to Rs 759 crore; Rs 250 crore BOPET film line approved", source:"Indian Chemical News", url:"https://www.indianchemicalnews.com/chemical/lite/srf-posts-record-q1-fy27-performance-pat-surges-76-on-strong-business-momentum-31207"}
 ]},
 BHARTIARTL: {items:[
 {date:"5 Nov 2026", headline:"Q2 FY27 net profit up 31% to Rs 8,888 crore; ARPU rises to Rs 271", source:"Business Today", url:"https://www.businesstoday.in/markets/stocks/story/bharti-airtel-q2-net-profit-rises-31-to-rs-8888-crore-arpu-climbs-to-rs-271-565993-2026-11-05"},
 {date:"7 Oct 2026", headline:"Raises all postpaid plans by Rs 50; entry plan now Rs 499", source:"The Tribune", url:"https://www.tribuneindia.com/news/business/airtel-hikes-postpaid-tariffs-by-rs-50-adds-free-annual-international-roaming/"},
 {date:"22 Jun 2026", headline:"Raises Airtel Africa stake to about 79% via share swap with promoter entity ICIL", source:"Free Press Journal", url:"https://www.freepressjournal.in/business/bharti-airtel-increases-airtel-africa-stake-to-79-allots-1467-crore-shares-to-icil"}
 ]},
 ABB: {items:[
 {date:"13 Nov 2026", headline:"Record Q3 CY2026 orders up 56% to Rs 4,733 crore; revenue up 19%, profit up 10% to Rs 440 crore", source:"Indian Chemical News", url:"https://www.indianchemicalnews.com/general/lite/abb-india-logs-record-q3-orders-up-56-revenue-rises-19-to-rs-3738-cr-32670"},
 {date:"31 Jul 2026", headline:"Record Q2 CY2026 orders up 50% to Rs 4,363 crore; Rs 90 special dividend declared", source:"Construction World", url:"https://www.constructionworld.in/policy-updates-and-economic-news/abb-india-q2-pat-rises-8---announces-rs-90-dividend/95497"}
 ]},
 CUMMINSIND: {items:[
 {date:"5 Nov 2026", headline:"Q2 FY27 sales up 4% to Rs 3,247 crore; net profit Rs 467 crore as commodity and freight costs bite", source:"Free Press Journal", url:"https://www.freepressjournal.in/business/cummins-india-q2-fy27-sales-rise-4-to-3247-crore-as-data-centre-and-manufacturing-demand-remains-strong-profit-before-tax-tumbles-284-to-601-crore-while-net-profit-stands-at-467-crore"},
 {date:"8 Oct 2026", headline:"Names Gbile Adewunmi Managing Director from 1 Nov 2026", source:"Autocar Professional", url:"https://www.autocarpro.in/news/cummins-india-appoints-gbile-adewunmi-as-managing-director-135127"},
 {date:"5 Aug 2026", headline:"Q1 FY27 sales up 18% to Rs 3,375 crore; net profit Rs 543 crore", source:"Indian Chemical News", url:"https://www.indianchemicalnews.com/general/cummins-india-posts-18-revenue-growth-in-q1-fy27-as-domestic-sales-drive-performance-31406"}
 ]},
 BHEL: {items:[
 {date:"11 Nov 2026", headline:"Wins Rs 600-900 crore Power Grid order for two synchronous condensers in Gujarat", source:"Business Today", url:"https://www.businesstoday.in/markets/stocks/story/bhel-shares-rise-on-order-win-from-power-grid-566800-2026-11-11"},
 {date:"4 Nov 2026", headline:"Secures Adani Power orders for four 2x800 MW thermal power projects", source:"BHEL press release", url:"https://www.bhel.com/bhel-secures-major-orders-adani-power-four-thermal-power-projects"},
 {date:"14 Oct 2026", headline:"Q2 FY27 net profit up 119% to Rs 821 crore; revenue up 24% to Rs 9,300 crore", source:"Free Press Journal", url:"https://www.freepressjournal.in/business/bhel-q2-fy27-results-net-profit-jumps-119-to-821-crore-revenue-rises-24-to-9300-crore"}
 ]},
 SIEMENS: {items:[
 {date:"6 Nov 2026", headline:"Q2 FY27 new orders up 38% to Rs 6,228 crore; revenue up 17% to Rs 5,734 crore, profit Rs 504 crore", source:"Siemens press release", url:"https://press.siemens.com/in/en/pressrelease/siemens-limited-reports-results-q2-fy-2027-revenue-170-pat-inr-504-crore"},
 {date:"3 Nov 2026", headline:"Delivers rail systems for 23-km Pune Metro Line 3, now in passenger service", source:"Siemens press release", url:"https://press.siemens.com/in/en/pressrelease/siemens-delivers-advanced-rail-technologies-pune-metro-line-3-corridor-under-public"},
 {date:"11 Aug 2026", headline:"Q1 FY27 new orders up 16.5% to Rs 6,328 crore; profit Rs 343 crore", source:"Siemens press release", url:"https://press.siemens.com/in/en/pressrelease/siemens-limited-reports-results-q1-fy-2027-revenue-148-pat-inr-343-crore"}
 ]},
 IRFC: {items:[
 {date:"15 Oct 2026", headline:"Q2 FY27 profit up 10% to Rs 1,958 crore; Rs 1.15 interim dividend declared", source:"Free Press Journal", url:"https://www.freepressjournal.in/business/irfc-profit-rises-1031-to-388569-crore-in-h1-fy27-declares-115-interim-dividend"},
 {date:"24 Jun 2026", headline:"Government sells up to 2% stake via offer for sale at Rs 91 floor price", source:"Business Today", url:"https://www.businesstoday.in/markets/stocks/story/irfc-share-price-ofs-kicks-off-floor-price-set-at-7-discount-538831-2026-06-24"},
 {date:"25 May 2026", headline:"Signs Rs 13,527 crore 20-year loan to refinance Hyderabad Metro debt", source:"Free Press Journal", url:"https://www.freepressjournal.in/business/irfc-signs-13527-crore-refinancing-deal-for-hyderabad-metro"}
 ]},
 RVNL: {items:[
 {date:"14 Nov 2026", headline:"Q2 FY27 consolidated profit up 10% to Rs 254 crore", source:"Construction World", url:"https://www.constructionworld.in/transport-infrastructure/metro-rail-and-railways-infrastructure/rvnl-q2-consolidated-profit-rises-10-per-cent-to-rs-2.54-billion/100330"},
 {date:"7 Sep 2026", headline:"Wins Rs 903 crore SJVN Thermal order for Buxar power plant rail siding", source:"Business Today", url:"https://www.businesstoday.in/markets/stocks/story/rvnl-shares-gain-2-after-rs-903-crore-sjvn-thermal-order-win-key-details-553547-2026-09-07"},
 {date:"28 Jul 2026", headline:"Wins Rs 359 crore East Central Railway order to double a 41-km line in Bihar", source:"Free Press Journal", url:"https://www.freepressjournal.in/business/rvnl-wins-35897-crore-railway-order-project-covers-4104-km-track-doubling-work"}
 ]},
 LT: {items:[
 {date:"2 Dec 2026", headline:"Wins 'major' (Rs 5,000-10,000 crore) EPC order for Bengaluru airport Terminal 2 Phase-II", source:"L&T press release", url:"https://www.larsentoubro.com/pressreleases/2026/2026-12-02-lt-wins-major-order-for-bengaluru-airport-expansion"},
 {date:"1 Dec 2026", headline:"Wins 'mega' (Rs 10,000-15,000 crore) orders from GRSE for two Next Generation Corvettes", source:"L&T press release", url:"https://www.larsentoubro.com/pressreleases/2026/2026-12-01-lt-wins-orders-mega-from-grse-for-construction-of-two-next-generation-corvettes"},
 {date:"27 Oct 2026", headline:"Q2 FY27 net profit up 33% to Rs 5,202 crore; record order inflow of Rs 1,47,665 crore", source:"Free Press Journal", url:"https://www.freepressjournal.in/business/lt-q2-results-net-profit-jumps-33-to-5202-crore-as-revenue-rises-16"}
 ]},
 BEL: {items:[
 {date:"10 Dec 2026", headline:"Wins additional orders worth Rs 755 crore", source:"PSU Watch", url:"https://psuwatch.com/defencewatch/bel-bags-additional-orders-worth-rs-755-crore"},
 {date:"9 Nov 2026", headline:"Wins additional orders worth Rs 909 crore", source:"Business Today", url:"https://www.businesstoday.in/markets/stocks/story/bharat-electronics-bags-additional-orders-worth-rs-909-crore-566461-2026-11-09"},
 {date:"30 Oct 2026", headline:"Q2 FY27 profit rises to Rs 1,541 crore; revenue up 26% to Rs 7,291 crore", source:"PSU Watch", url:"https://psuwatch.com/defencewatch/bels-net-profit-rises-15-to-rs-2589-crore-in-h1-fy27"}
 ]},
 MAZDOCK: {items:[
 {date:"27 Oct 2026", headline:"Q2 FY27 profit down 54% to Rs 344 crore as revenue falls 16%; Rs 5 interim dividend", source:"Business Today", url:"https://www.businesstoday.in/markets/stocks/story/mazagon-dock-shares-tumble-14-from-days-high-as-q2-profit-tanks-52-563957-2026-10-27"},
 {date:"8 Sep 2026", headline:"Secures Rs 118 crore order from MSETCL", source:"Power Line Magazine", url:"https://powerline.net.in/2026/09/08/mazagon-dock-shipbuilders-secures-rs-1-18-billion-order-from-msetcl/"},
 {date:"13 Apr 2026", headline:"Takes 51% majority stake in Sri Lanka's Colombo Dockyard", source:"The Week", url:"https://www.theweek.in/news/maritime/2026/04/13/shipbuilding-deal-mdl-cdplc-colombo.html"}
 ]},
 SOLARINDS: {items:[
 {date:"3 Nov 2026", headline:"Q2 FY27 profit up 80% to Rs 650 crore; revenue up 69% to Rs 3,519 crore", source:"Business Today", url:"https://www.businesstoday.in/markets/stocks/story/solar-industries-q2-earnings-net-profit-rises-revenue-crosses-rs-3500-crore-mark-565387-2026-11-03"},
 {date:"14 Sep 2026", headline:"To acquire South Africa's Omnia Holdings for about Rs 12,951 crore in an all-cash deal", source:"Business Today", url:"https://www.businesstoday.in/markets/stocks/story/solar-industries-to-acquire-south-african-firm-omnia-holdings-for-rs-12951-crore-555402-2026-09-14"}
 ]},
 HAL: {items:[
 {date:"9 Dec 2026", headline:"Signs Rs 650 crore defence ministry contract to upgrade EO/IR systems on 32 Coast Guard Dornier aircraft", source:"PSU Watch", url:"https://psuwatch.com/defencewatch/mod-signs-rs-650-crore-contract-with-hal-for-upgraded-eoir-systems-on-32-icg-dornier-aircraft"},
 {date:"12 Nov 2026", headline:"Q2 FY27 profit up 11% to Rs 1,839 crore; revenue up 15% to Rs 7,613 crore", source:"Business Today", url:"https://www.businesstoday.in/markets/stocks/story/hal-q2-earnings-net-profit-rises-to-rs-1839-crore-revenue-up-15-567041-2026-11-12"}
 ]},
 PTCIL: {items:[
 {date:"10 Dec 2026", headline:"Gets Indian Air Force order to design and develop a 1,000 kg aerial bomb", source:"Business Today", url:"https://www.businesstoday.in/markets/stocks/story/ptc-industries-shares-jump-as-company-bags-order-from-indian-air-force-572397-2026-12-10"},
 {date:"23 Nov 2026", headline:"Wins Indian defence order for about 400 tonnes of titanium products", source:"PTC Industries press release", url:"https://www.ptcil.com/PDF/Investors/press-releases/2026/PTC-Industries-Secures-Major-Indian-Defence-Order-for-400-Tonnes-of-Titanium-Products-Strengthening-Indias-Defence-Self-Reliance.pdf"},
 {date:"13 Oct 2026", headline:"Raises Rs 1,800 crore through QIP at Rs 21,060 a share", source:"Free Press Journal", url:"https://www.freepressjournal.in/business/ptc-industries-raises-1800-crore-via-qip-oversubscribed-by-five-times"}
 ]},
 MTARTECH: {items:[
 {date:"10 Dec 2026", headline:"Signs MoU with Telangana for about 60 acres; plans Rs 1,000 crore investment over five years", source:"UNI", url:"https://www.uniindia.com/business-economy/business-telangana-mtar/273329"},
 {date:"26 Aug 2026", headline:"Wins Rs 127 crore NPCIL order for coolant channel assemblies", source:"Free Press Journal", url:"https://www.freepressjournal.in/business/mtar-technologies-secures-1267-crore-order-from-nuclear-power-corporation"},
 {date:"30 Jul 2026", headline:"International customer raises its order to $324.62 million (about Rs 3,100 crore)", source:"Construction World", url:"https://www.constructionworld.in/policy-updates-and-economic-news/mtar-technologies-receives-amended-purchase-order/95438"}
 ]},
 IDEA: {items:[
 {date:"4 Dec 2026", headline:"DoT extends 22 MHz of expiring spectrum in four circles by three months", source:"Communications Today", url:"https://www.communicationstoday.co.in/dot-grants-vi-three-month-extension-for-22-mhz-spectrum/"},
 {date:"12 Nov 2026", headline:"Q2 FY27 loss widens to Rs 5,975 crore; revenue up 6% to Rs 11,884 crore, ARPU Rs 198", source:"Free Press Journal", url:"https://www.freepressjournal.in/business/vodafone-idea-q2-loss-widens-to-rs-5975-crore-even-as-revenue-rises-6-to-reach-rs-11884-crore"},
 {date:"11 Sep 2026", headline:"SBI-led lenders agree to about $3.5 billion debt package, per report", source:"Business Today", url:"https://www.businesstoday.in/latest/corporate/story/sbi-led-group-agrees-to-3-5-billion-debt-package-for-vodafone-idea-to-fuel-network-push-report-554734-2026-09-11"}
 ]},
 INDUSTOWER: {items:[
 {date:"27 Oct 2026", headline:"Q2 FY27 revenue up 4% to Rs 8,516 crore; net profit down 2.5% to Rs 1,793 crore", source:"Communications Today", url:"https://www.communicationstoday.co.in/indus-towers-q2-reports-higher-revenue-and-ebitda-net-profit-slips/"},
 {date:"30 Jul 2026", headline:"Gets licences in Namibia, Zambia and Uganda; Africa operations to start in September quarter", source:"Communications Today", url:"https://www.communicationstoday.co.in/indus-towers-africa-bet-moves-from-plan-to-execution/"}
 ]},
 TATACOMM: {items:[
 {date:"26 Oct 2026", headline:"To build a 10,000 km AI-ready fibre network in India, investing up to $450 million", source:"Tata Communications press release", url:"https://www.tatacommunications.com/press-release/tata-communications-to-build-indias-ai-super-highway"},
 {date:"15 Oct 2026", headline:"Q2 FY27 net profit up 86% to Rs 341 crore; revenue up 9.6% to Rs 6,688 crore", source:"Tata Communications press release", url:"https://www.tatacommunications.com/press-release/q2-fy2027-financial-results"},
 {date:"30 Jun 2026", headline:"Invests in two new India-Singapore subsea cable systems from Mumbai and Chennai", source:"Tata Communications press release", url:"https://www.tatacommunications.com/press-release/india-singapore-digital-corridor-ai-ready-connectivity"}
 ]}
 };


 // ======================================================================
 // PRODUCT REGISTRY
 // Each product supplies: metadata, zones (clickable component anchors),
 // suppliers (financial data), camera views, an optional deep-dive, and a
 // build(ctx) function that constructs its own 3D geometry into the
 // generic layer groups the engine hands it. Everything else (layer
 // crossfade, callouts, mobile labels, financial panel, explode/section,
 // raycasting) is shared engine code (src/components/sector-explorer/engine.ts)
 // and works for any product that follows this contract. A new sector also needs
 // its loader line in ./sectors/load.ts (validate:content checks the two match).
 // ======================================================================
 var PRODUCTS = { nifty50, nifty500, niftymidcap150, niftysmallcap250, ev4w, semiconductors, datacenter, railways, naval, aerospace, telecom5g, solarmodules, energy, realestate, pharma, hospitals, capmarkets, transmission, consumerinternet, banks, insurance, hotels, itservices, autos, chemicals, fmcg, consumerbrands, machinery, metals, semicon2, rareearth, defenceproc, ecms, pliacc, greenh2 };


export { PRODUCTS, NEWS, ASOF, SRC, NEWS_ASOF };
