import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { getFlowsData, getWatchlistFlows, type FlowsData, type WatchlistFlows } from "@/lib/flows/query";
import { PERIOD_LABEL, periodMonths, type Period } from "@/lib/flows/periods";
import { SECTOR_SHORT } from "@/lib/flows/sectors";
import { fmtDay, fmtMonth } from "@/lib/format";
import { FlowCard, NotYet } from "./FlowCard";
import { CashChart } from "./CashChart";
import { FuturesChart } from "./FuturesChart";
import { StakeTable } from "./StakeTable";
import { DealsTable } from "./DealsTable";
import { WatchTable } from "./WatchTable";
import { toneText } from "./parts";
import { dayRange, signedCr, weekday } from "./format";

/**
 * The FII / DII view on /updates for one period (?period=): market-wide cash flows and FII index-futures
 * positioning beside NSDL's sector flows, then the reader's watchlist, then quarterly stake changes and
 * FII/DII bulk and block deals. The industry picked narrows only the last two, which are per company and
 * exact; the rest is the whole market.
 *
 * Phones and tablets: one column. On a desktop the blocks pair up: cash and futures | sector flows,
 * stake changes | deals; the watchlist runs the full width between them.
 */
export function FlowsView({ period, sectorSlug, sectorName }: { period: Period; sectorSlug?: string; sectorName?: string }) {
  return (
    <Suspense fallback={<FlowsSkeleton />}>
      <FlowsContent period={period} sectorSlug={sectorSlug} sectorName={sectorName} />
    </Suspense>
  );
}

const PAIR = "grid grid-cols-1 gap-x-14 gap-y-10 lg:grid-cols-2";

async function FlowsContent({ period, sectorSlug, sectorName }: { period: Period; sectorSlug?: string; sectorName?: string }) {
  const user = await getCurrentUser();
  const data = await getFlowsData(period, sectorSlug);
  const watch = await getWatchlistFlows(user?.id ?? null, period, data.from);
  // "1 Oct to 30 Oct 2026"; one day reads as itself.
  const range = dayRange(data.from, data.latest);
  return (
    <div className="flex flex-col gap-10">
      <div className={PAIR}>
        <div className="flex min-w-0 flex-col gap-10">
          <CashCard cash={data.cash} period={period} range={range} failed={data.failed.includes("cash")} />
          <FuturesCard futures={data.futures} failed={data.failed.includes("futures")} />
        </div>
        <SectorCard sectors={data.sectors} period={period} failed={data.failed.includes("sectors")} />
      </div>
      <WatchlistCard watch={watch} period={period} range={range} />
      <div className={PAIR}>
        <StakeCard stakes={data.stakes} period={period} sectorName={sectorName} failed={data.failed.includes("stakes")} />
        <DealsCard deals={data.deals} period={period} range={range} sectorName={sectorName} failed={data.failed.includes("deals")} />
      </div>
      <p className="max-w-[51rem] text-[15px] text-ink-soft">
        Every block shows its source and the dates it covers. There is no daily FII/DII buying figure for single stocks: the exchanges publish it only for the
        market as a whole.
      </p>
    </div>
  );
}

/** A block whose read failed (a database timeout): said so, rather than "nothing stored yet". */
function LoadFailed() {
  return <NotYet>Couldn&rsquo;t load these figures right now. Refresh the page to try again.</NotYet>;
}

// The whole market, whatever industry is picked: said in the block's source line.
const MARKET_WIDE = "whole market";

// ---------------------------------------------------------------- market cash

// "Past month", "Past 3 months": the column that adds the period up.
const past = (p: Period) => `Past ${PERIOD_LABEL[p].replace(/^1 /, "")}`;

function CashCard({ cash, period, range, failed }: { cash: FlowsData["cash"]; period: Period; range: string; failed: boolean }) {
  const short = cash && cash.firstStored > cash.from;
  // The little squares tie each row to its bars in the chart (FII / DII colours); a figure's own colour is
  // its direction (net buying green, net selling red), as everywhere else on the site.
  const rows = cash
    ? [
        { key: "bg-fii", label: "Foreign investors (FII)", latest: cash.latest.fiiNetCr, total: cash.total.fiiNetCr },
        { key: "bg-dii", label: "Domestic institutions (DII)", latest: cash.latest.diiNetCr, total: cash.total.diiNetCr },
      ]
    : [];
  return (
    <FlowCard
      title="Cash market"
      info="Net buying (buys minus sells) in the cash market by foreign (FII/FPI) and domestic (DII: mutual funds, insurers, banks) institutions. From 30 Oct 2026, NSE's evening figures for NSE, BSE and MSEI together; before that, the official confirmed figures from NSDL and, for DII before Jun 2026, SEBI's mutual-fund figures. Daily bars up to three months, weekly beyond."
      source={[cash ? [...new Set(cash.sources.map((s) => SOURCE_SHORT[s.source]))].join(", ") : "NSE", range, "₹ crore", MARKET_WIDE]}
    >
      {!cash ? (
        failed ? <LoadFailed /> : <NotYet>Collected each trading day from NSE after the close; the first figures appear after the next update.</NotYet>
      ) : (
        <>
          <table className="ruled border-t-2 border-ink">
            <thead>
              <tr>
                <th>
                  <span className="sr-only">Investor</span>
                </th>
                <th className="r">{weekday(cash.latest.day)}</th>
                {period !== "1D" && <th className="r">{past(period)}</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label}>
                  <td>
                    <span aria-hidden="true" className={"mr-2 inline-block h-2.5 w-2.5 " + r.key} />
                    {r.label}
                  </td>
                  <td className={"r num font-semibold whitespace-nowrap " + toneText(r.latest)}>{signedCr(r.latest)}</td>
                  {period !== "1D" && <td className={"r num font-semibold whitespace-nowrap " + toneText(r.total)}>{signedCr(r.total)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-2">
            <CashChart bars={cash.bars} grain={cash.grain} />
          </div>
          <SourceNote sources={cash.sources} />
          {short && (
            <p className="text-[13px] text-ink-soft">
              History starts on {fmtDay(cash.firstStored)}: the {PERIOD_LABEL[period]} total covers the {cash.total.sessions} session
              {cash.total.sessions === 1 ? "" : "s"} stored since then.
            </p>
          )}
        </>
      )}
    </FlowCard>
  );
}

const SOURCE_SHORT: Record<string, string> = { nse: "NSE provisional", nsdl: "NSDL", "sebi-mf": "SEBI" };
const SOURCE_NAME: Record<string, string> = {
  nse: "NSE provisional",
  nsdl: "NSDL confirmed",
  "sebi-mf": "mutual funds only (SEBI)",
};

/**
 * Which source covers which dates, when the period mixes them: NSE publishes only the latest day, so
 * earlier days use the official confirmed figures (NSDL; for DII before Jun 2026, SEBI's mutual-fund
 * figures, which leave out insurers and banks).
 */
function SourceNote({ sources }: { sources: NonNullable<FlowsData["cash"]>["sources"] }) {
  if (sources.every((s) => s.source === "nse")) return null;
  const line = (who: "FII" | "DII") =>
    sources
      .filter((s) => s.who === who)
      .map((s) => `${SOURCE_NAME[s.source]} ${dayRange(s.from, s.to)}${s.filled ? ` (${s.filled} day${s.filled > 1 ? "s" : ""} filled from the earlier source)` : ""}`)
      .join("; ");
  return (
    <p className="text-[13px] leading-relaxed text-ink-soft">
      FII: {line("FII")}. DII: {line("DII")}. NSDL figures are dated by the trade day.
    </p>
  );
}

// ---------------------------------------------------------------- FII index futures

// The words fit inside a part of the bar only when it is at least this wide (% of the bar).
const LABEL_FITS = 22;

function FuturesCard({ futures, failed }: { futures: FlowsData["futures"]; failed: boolean }) {
  const long = futures ? Math.round(futures.longPct) : 0;
  const change = futures?.base ? long - Math.round(futures.base.longPct) : null;
  const inside = long >= LABEL_FITS && 100 - long >= LABEL_FITS;
  return (
    <FlowCard
      title="FII index futures"
      info="Of all the index-futures contracts foreign institutions hold, the share that are long (betting on a rise). Below 50% means they are net short the index. The change compares with the last trading day before the period."
      source={["NSE participant open interest", futures ? fmtDay(futures.day) : "daily", MARKET_WIDE]}
    >
      {!futures ? (
        failed ? <LoadFailed /> : <NotYet>Collected each trading day from NSE&rsquo;s participant-wise open interest file.</NotYet>
      ) : (
        <>
          {/* Long in the FII colour, short in grey: a position, not a gain or a loss. */}
          <div role="img" aria-label={`${long}% of contracts long, ${100 - long}% short`}>
            <div className="flex h-[34px] text-sm font-semibold">
              <span className="flex items-center overflow-hidden bg-fii pl-2.5 whitespace-nowrap text-white" style={{ width: `${futures.longPct}%` }}>
                {inside && `Long ${long}%`}
              </span>
              <span className="flex flex-1 items-center justify-end overflow-hidden bg-panel-2 pr-2.5 whitespace-nowrap text-ink">{inside && `Short ${100 - long}%`}</span>
            </div>
            {!inside && (
              <div className="mt-1.5 flex justify-between text-sm font-semibold text-ink">
                <span>Long {long}%</span>
                <span>Short {100 - long}%</span>
              </div>
            )}
          </div>
          <p className="text-[15px] text-ink-soft">
            {change == null || !futures.base
              ? `History is stored from ${fmtDay(futures.firstStored)}, so there is nothing to compare with before then.`
              : change === 0
                ? `The same share long as on ${fmtDay(futures.base.day)}.`
                : `${Math.abs(change)} point${Math.abs(change) === 1 ? "" : "s"} ${change > 0 ? "more" : "less"} long than on ${fmtDay(futures.base.day)}.`}
          </p>
          <FuturesChart points={futures.points} />
        </>
      )}
    </FlowCard>
  );
}

// ---------------------------------------------------------------- NSDL sector flows

const SHOW_EACH_SIDE = 5;

function SectorCard({ sectors, period, failed }: { sectors: FlowsData["sectors"]; period: Period; failed: boolean }) {
  // The five highest and five lowest.
  const rows = sectors ? sectors.rows.filter((_, i) => i < SHOW_EACH_SIDE || i >= sectors.rows.length - SHOW_EACH_SIDE) : [];
  const peak = Math.max(1, ...rows.map((r) => Math.abs(r.netCr)));
  return (
    <FlowCard
      title="Foreign flows by sector"
      info="Net foreign portfolio investment into each sector's shares, added up over the NSDL fortnights in the period (NSDL publishes after the 15th and the month end; a shorter period shows the latest fortnight). The five highest and five lowest are shown."
      source={[
        "NSDL fortnightly",
        sectors && dayRange(sectors.from, sectors.to),
        "₹ crore",
        sectors && sectors.rows.length > rows.length && `${SHOW_EACH_SIDE} highest and ${SHOW_EACH_SIDE} lowest of ${sectors.rows.length} sectors`,
        !sectors
          ? MARKET_WIDE
          : sectors.clipped
            ? sectors.beforeSectorList && sectors.storedFrom <= MAY_2022
              ? "from May 2022, when NSDL's current sectors start"
              : `stored from ${fmtDay(sectors.storedFrom)}`
            : periodMonths(period) < 1
              ? "the latest fortnight"
              : `${sectors.fortnights} fortnight${sectors.fortnights > 1 ? "s" : ""}`,
      ]}
    >
      {!sectors ? (
        failed ? <LoadFailed /> : <NotYet>Collected from NSDL each fortnight (after the 15th and the month end).</NotYet>
      ) : (
        <>
          {/* Bars grow from a centre line: money in to the right (green), money out to the left (red). */}
          <table className="w-full border-collapse border-t-2 border-ink text-[15px]">
            <tbody>
              {rows.map((r) => {
                const w = (Math.abs(r.netCr) / peak) * 48;
                return (
                  <tr key={r.sector} className="border-b border-line">
                    <th scope="row" title={r.sector} className="w-[8.75rem] max-w-[8.75rem] truncate py-0 pr-2 text-left font-normal text-ink sm:w-[10.5rem] sm:max-w-[10.5rem] sm:pr-3">
                      {SECTOR_SHORT[r.sector] ?? r.sector}
                    </th>
                    <td className="p-0">
                      <div aria-hidden="true" className="relative h-9">
                        <span className="absolute inset-y-0 left-1/2 w-px bg-ink" />
                        <span className={"absolute inset-y-1.5 " + (r.netCr >= 0 ? "bg-pos" : "bg-danger")} style={r.netCr >= 0 ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }} />
                      </div>
                    </td>
                    <td className={"num w-[5.25rem] py-0 pl-3 text-right font-semibold whitespace-nowrap " + toneText(r.netCr)}>{signedCr(r.netCr)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {sectors.totalCr != null && (
            <p className="text-[15px] text-ink-soft">
              All {sectors.rows.length > rows.length ? `${sectors.rows.length} ` : ""}sectors together: <span className={"num font-semibold " + toneText(sectors.totalCr)}>{signedCr(sectors.totalCr)}</span> crore.
            </p>
          )}
        </>
      )}
    </FlowCard>
  );
}

// ---------------------------------------------------------------- your watchlist

function WatchlistCard({ watch, period, range }: { watch: WatchlistFlows; period: Period; range: string }) {
  const quarterly = periodMonths(period) < 3;
  return (
    <FlowCard
      title="Your watchlist: who is buying and selling"
      info="Every stock you saved, whatever industry is picked: foreign (FII) and domestic (DII) institutions' holding and its change over the period, and their bulk or block deals in it. Holdings change only with each quarterly filing, so a period under three months shows the latest quarter against the one before."
      source={[
        "Shareholding filings",
        `${quarterly ? "latest quarter against the one before" : `change over ${PERIOD_LABEL[period]}`}, in percentage points of the company's equity`,
        "biggest moves first",
        `deals ${dealsWhen(range)}`,
      ]}
    >
      {!watch.signedIn ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-y border-line py-5">
          <NotYet>Sign in to see FII and DII moves in the stocks you&rsquo;ve saved.</NotYet>
          <Link href="/login?next=%2Fupdates%3Fview%3Dflows" className="btn btn-solid">
            Sign in
          </Link>
        </div>
      ) : watch.rows.length === 0 ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-y border-line py-5">
          <NotYet>Your watchlist is empty. Save companies with the heart beside any ticker and their FII and DII moves show up here.</NotYet>
          <Link href="/watchlist" className="btn">
            Open watchlist
          </Link>
        </div>
      ) : (
        <WatchTable rows={watch.rows} />
      )}
    </FlowCard>
  );
}

// ---------------------------------------------------------------- stake changes

function StakeCard({ stakes, period, sectorName, failed }: { stakes: FlowsData["stakes"]; period: Period; sectorName?: string; failed: boolean }) {
  return (
    <FlowCard
      title="Stake changes in covered companies"
      info="Foreign (FII) and domestic (DII) institutions' holding in each covered company and its change over the period, biggest moves first; tap Holding or the change heading to sort. Companies file every quarter, so a period under three months shows the latest quarter. Under the change: quarters in a row it has moved that way."
      source={["Shareholding filings", stakes?.quarter ? `latest ${fmtMonth(stakes.quarter)} quarter` : "quarterly", "% of equity", sectorName, periodMonths(period) < 3 && "latest quarter against the one before"]}
    >
      {failed ? (
        <LoadFailed />
      ) : !stakes || stakes.rows.length === 0 ? (
        <NotYet>
          No shareholding filings are stored yet{sectorName ? ` for ${sectorName}` : ""}. They are read from each company&rsquo;s quarterly filing with the daily company update.
        </NotYet>
      ) : (
        <StakeTable rows={stakes.rows} where={sectorName} compact={!!sectorName} />
      )}
    </FlowCard>
  );
}

// ---------------------------------------------------------------- bulk and block deals

function DealsCard({ deals, period, range, sectorName, failed }: { deals: FlowsData["deals"]; period: Period; range: string; sectorName?: string; failed: boolean }) {
  return (
    <FlowCard
      title="Bulk and block deals"
      info="Named large trades by foreign (FII) and domestic (DII) institutions in covered companies: bulk deals (one client trading over 0.5% of the company's shares in a day) and block deals (big negotiated trades), tagged from the client's name. Brokers' own desks, individuals, trades under ₹1 crore, and shares that iShares and some other fund houses moved between their own accounts are left out. Tap a heading to sort."
      source={["NSE bulk and block deals", range, "₹ crore", "FII and DII only", sectorName]}
    >
      {!deals ? (
        failed ? <LoadFailed /> : <NotYet>Collected each trading day from NSE; the first deals appear after the next update.</NotYet>
      ) : deals.length === 0 ? (
        <NotYet>
          We found no FII or DII bulk or block deals{sectorName ? ` in ${sectorName}` : ""} in the last {PERIOD_LABEL[period]}.
        </NotYet>
      ) : (
        <DealsTable deals={deals} />
      )}
    </FlowCard>
  );
}

function FlowsSkeleton() {
  const block = (lines: number) => (
    <div className="flex animate-pulse flex-col gap-3">
      <div className="h-6 w-56 max-w-full bg-panel-2" />
      <div className="h-3 w-72 max-w-full bg-panel-2" />
      <div className="border-t-2 border-ink">
        {Array.from({ length: lines }, (_, i) => (
          <div key={i} className="border-b border-line py-3">
            <div className="h-4 w-full bg-panel-2" />
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div aria-busy="true" aria-label="Loading FII and DII data" className="flex flex-col gap-10">
      <div className={PAIR}>
        {block(6)}
        {block(8)}
      </div>
      {block(4)}
    </div>
  );
}

// NSDL's current sector list starts with the fortnight after 30 Apr 2022.
const MAY_2022 = new Date(Date.UTC(2022, 4, 1));

// "from 1 Oct to 30 Oct 2026", or "on 30 Oct 2026" for one day.
const dealsWhen = (range: string) => (range.includes(" to ") ? `from ${range}` : `on ${range}`);
