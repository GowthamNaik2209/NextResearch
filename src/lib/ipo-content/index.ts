// Upcoming-IPO decks: one authored `IpoReport` per company (./<slug>.ts), joined with the sector
// content so a listed peer we already cover opens the regular stock pop-up. `IpoDeck` is plain,
// serializable data for the client slide viewer (components/ipo).
import { companyFinancials, findSupplierByTicker, parseCrore, type SectorSupplier } from "../sector-content";
import type { IpoReport, IpoStage } from "./types";
import { financialsVersion } from "@/lib/financials/store";
import { ipoLivePatch, ipoLiveVersion, mergeIpoLive } from "./live-store";
import { istToday, liveIpoStatus } from "./status";
import { expandLive } from "./live";
import { priceBandTop } from "./band";

export { priceBandTop };
import { jioPlatforms } from "./jio-platforms";
import { nse } from "./nse";
import { zepto } from "./zepto";
import { phonepe } from "./phonepe";
import { manipalHospitals } from "./manipal-hospitals";
import { oyo } from "./oyo";
import { zetwerk } from "./zetwerk";
import { parasHealthcare } from "./paras-healthcare";
import { mahanadiCoalfields } from "./mahanadi-coalfields";
import { crystalCropProtection } from "./crystal-crop-protection";
import { foodlink } from "./foodlink";
import { integrisMedtech } from "./integris-medtech";
import { matangiRubber } from "./matangi-rubber";
import { monomarkEngineering } from "./monomark-engineering";
import { encubeEthicals } from "./encube-ethicals";
import { svatantraMicrofin } from "./svatantra-microfin";
import { applContainers } from "./appl-containers";
import { sagarDefenceEngineering } from "./sagar-defence-engineering";
import { anjaliLabtech } from "./anjali-labtech";
import { supreetChemicals } from "./supreet-chemicals";
import { abakkusAssetManager } from "./abakkus-asset-manager";
import { baangangaGoldDiamond } from "./baanganga-gold-diamond";
import { carlsbergIndia } from "./carlsberg-india";
import { ekkaaElectronics } from "./ekkaa-electronics";
import { geminiEdiblesFats } from "./gemini-edibles-fats";
import { hotelPoloTowers } from "./hotel-polo-towers";
import { krishnaBuildspace } from "./krishna-buildspace";
import { madhurIronSteel } from "./madhur-iron-steel";
import { oswalCables } from "./oswal-cables";
import { razorpay } from "./razorpay";
import { shriramFoodIndustry } from "./shriram-food-industry";
import { sillvertonIndustries } from "./sillverton-industries";
import { tablespaceTechnologies } from "./tablespace-technologies";
import { translineTechnologies } from "./transline-technologies";
import { ujinPharma } from "./ujin-pharma";
import { vardaanBiotech } from "./vardaan-biotech";

export type { IpoReport, IpoStage } from "./types";

const IPOS: IpoReport[] = [
  sagarDefenceEngineering, anjaliLabtech, supreetChemicals,
  abakkusAssetManager, baangangaGoldDiamond, carlsbergIndia, ekkaaElectronics, geminiEdiblesFats, hotelPoloTowers, krishnaBuildspace, madhurIronSteel, oswalCables, razorpay, shriramFoodIndustry, sillvertonIndustries, tablespaceTechnologies, translineTechnologies, ujinPharma, vardaanBiotech,
  svatantraMicrofin, applContainers,
  foodlink, integrisMedtech, matangiRubber, monomarkEngineering, encubeEthicals,
  mahanadiCoalfields, crystalCropProtection,
  zetwerk, jioPlatforms, parasHealthcare, zepto, phonepe, oyo, nse, manipalHospitals,
];

// Nearest to listing first: open, then dated, then approved, then filed; recent listings last.
const STAGE_ORDER: Record<IpoStage, number> = { open: 0, upcoming: 1, approved: 2, filed: 3, listed: 4 };
const byStage = (a: { status: { stage: IpoStage } }, b: { status: { stage: IpoStage } }) => STAGE_ORDER[a.status.stage] - STAGE_ORDER[b.status.stage];

// The authored stage and chip ("Opens 21 Oct") are written once and go stale; every read rolls them
// forward to `today` (IST) from the dated timeline (liveIpoStatus), keeping the authored ones when
// the timeline has no dated opening, closing or listing to go by.
export function listIpos(today = istToday()): IpoReport[] {
  return IPOS.map((r) => liveIpoStatus(expandLive(withLive(r), today), today)).sort(byStage);
}

/** The stage as authored, before the timeline rolls it forward: a deck the timeline alone has moved
 *  to "listed" (e.g. on listing day) is not yet held to the listed-deck rules until it is updated. */
export function authoredStage(slug: string): IpoStage | null {
  return IPOS.find((x) => x.slug === slug)?.status.stage ?? null;
}

/** The deck exactly as authored in code, without the database's facts. */
export function authoredIpo(slug: string): IpoReport | null {
  return IPOS.find((x) => x.slug === slug) ?? null;
}

/** The authored deck with the database's moving facts laid over it (./live-store.ts). */
const withLive = (r: IpoReport) => mergeIpoLive(r, ipoLivePatch(r.slug));

/** The deck with the database's facts, before `live` is expanded and the status rolled forward. */
export function unexpandedIpo(slug: string): IpoReport | null {
  const r = authoredIpo(slug);
  return r ? withLive(r) : null;
}

export function getIpo(slug: string, today = istToday()): IpoReport | null {
  const r = IPOS.find((x) => x.slug === slug);
  return r ? liveIpoStatus(expandLive(withLive(r), today), today) : null;
}

// After the join every peer has all three figures (null when unknown). `asOf` is the shared table's
// date for an NSE peer, the deck's own `asOf` for a peer with no NSE listing.
export type IpoPeer = Omit<IpoReport["peers"][number], "mcapCr" | "revenueCr" | "pe"> & {
  mcapCr: number | null;
  revenueCr: number | null;
  pe: number | null;
  asOf: string;
  supplier: SectorSupplier | null;
};

/**
 * A listed deck's own current figures, from the company table (one source, one date, same as the
 * peers and every industry page): price, market cap and P/E as of the table's snapshot, against the
 * authored issue price. Null until the deck names a ticker the table tracks.
 */
export type IpoNow = {
  ticker: string;
  price: number | null;
  mcapCr: number | null;
  pe: number | null;
  asOf: string | null;
  issuePrice: number | null;
  /** Top of the authored price band (₹), the comparison while no final issue price is authored. */
  bandTop: number | null;
  /** What vsIssuePct is measured against: the final issue price, else the top of the price band. */
  vsBasis: "issue" | "band-top" | null;
  /** Current price vs the issue price (or, without one, the top of the price band), %. */
  vsIssuePct: number | null;
  supplier: SectorSupplier | null;
};

export type IpoDeck = Omit<IpoReport, "peers"> & { peers: IpoPeer[]; now: IpoNow | null };

/** "Rs 1,651" -> 1651. */
const rupees = (s: string | null | undefined) => {
  const n = s ? parseFloat(s.replace(/[^\d.]/g, "")) : NaN;
  return Number.isFinite(n) ? n : null;
};


function nowFigures(r: IpoReport): IpoNow | null {
  const f = r.ticker ? companyFinancials(r.ticker) : null;
  if (!r.ticker || !f) return null;
  const price = rupees(f.price);
  const issuePrice = r.issue.issuePrice ?? null;
  // Just listed, before the final issue price is authored (it is never guessed), the band's top
  // is the fair yardstick: issues are almost always priced there, and the panel says which it is.
  const bandTop = priceBandTop(r.issue.priceBand);
  const base = issuePrice ?? bandTop;
  return {
    ticker: r.ticker,
    price,
    mcapCr: parseCrore(f.mcap),
    pe: f.kpi?.[0] ?? null,
    asOf: f.asOf ?? null,
    issuePrice,
    bandTop,
    vsBasis: issuePrice ? "issue" : bandTop ? "band-top" : null,
    vsIssuePct: price != null && base ? (price / base - 1) * 100 : null,
    supplier: findSupplierByTicker(r.ticker),
  };
}

export function buildIpoDeck(r: IpoReport): IpoDeck {
  return {
    ...r,
    now: nowFigures(r),
    peers: r.peers.map((p) => {
      const f = p.ticker ? companyFinancials(p.ticker) : null;
      const supplier = p.ticker ? findSupplierByTicker(p.ticker) : null;
      if (f) return { ...p, mcapCr: parseCrore(f.mcap), revenueCr: f.rev?.[4] ?? null, pe: f.kpi?.[0] ?? null, asOf: f.asOf ?? r.asOf, supplier };
      return { ...p, mcapCr: p.mcapCr ?? null, revenueCr: p.revenueCr ?? null, pe: p.pe ?? null, asOf: r.asOf, supplier };
    }),
  };
}

// The peer join reads the company table and the moving facts, so it is rebuilt only when either is
// installed again; the status is rolled forward on every call, as it depends on the day.
let joinedKey = "";
let joined: IpoDeck[] = [];
function joinedDecks(): IpoDeck[] {
  const key = `${financialsVersion()}:${ipoLiveVersion()}`;
  if (key !== joinedKey) {
    joined = IPOS.map((r) => buildIpoDeck(withLive(r)));
    joinedKey = key;
  }
  return joined;
}

export function listIpoDecks(today = istToday()): IpoDeck[] {
  return joinedDecks().map((d) => liveIpoStatus(expandLive(d, today), today)).sort(byStage);
}
