"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { InfoTip } from "@/components/InfoTip";
import { SectionHead, SourceLine } from "./parts";
import { useSegmentTip } from "@/components/charts/SegmentTip";
import { fmtDay } from "@/lib/format";
import { openAssistantOn } from "@/components/assistant/ask-bus";
import { SparkIcon } from "@/components/assistant/SparkIcon";
import { slugify } from "@/lib/slugify";
import { croreText, readableName } from "@/lib/intelligence/shape";
import type { DealGroup, IntelligencePayload, StakeTrend, TimelineKind } from "@/lib/intelligence/types";

// The stock pop-up's "NextResearch Intel" tab (docs/superpowers/specs/2026-12-15-intelligence-tab-design.md):
// what changed lately and who is moving money, from the platform's own stored data. Fetched on the
// tab's first open and kept per ticker for the session; a section with nothing to show is left out.

const cache = new Map<string, IntelligencePayload>();
const inflight = new Map<string, Promise<IntelligencePayload | null>>();

function load(ticker: string): Promise<IntelligencePayload | null> {
  let p = inflight.get(ticker);
  if (!p) {
    p = fetch(`/api/stock/${encodeURIComponent(ticker)}/intelligence`)
      .then((r) => (r.ok ? (r.json() as Promise<IntelligencePayload>) : null))
      .catch(() => null)
      .then((v) => {
        // A payload with a failed part isn't kept: the next open tries again.
        if (v && v.failed.length === 0) cache.set(ticker, v);
        return v;
      })
      .finally(() => inflight.delete(ticker));
    inflight.set(ticker, p);
  }
  return p;
}

const KIND_LABEL: Record<TimelineKind, string> = {
  results: "Results",
  orders: "Order",
  deals: "Deal / stake",
  payouts: "Payout",
  ratings: "Rating",
  management: "Management",
  other: "Filing",
  deal: "Bulk / block",
  stake: "Holding",
};

const shortDay = (ymd: string) => fmtDay(`${ymd}T00:00:00Z`).replace(/ \d{4}$/, "");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const quarterShort = (ymd: string) => `${MONTHS[Number(ymd.slice(5, 7)) - 1]} ${ymd.slice(2, 4)}`;
const quarterLong = (ymd: string) => `${MONTHS[Number(ymd.slice(5, 7)) - 1]} ${ymd.slice(0, 4)}`;
const pts = (v: number) => (Math.abs(v) < 0.005 ? "0.00" : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(2)}`);
const rupees = (v: number) => `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const tone = (v: number | null | undefined) => (v == null || Math.abs(v) < 0.005 ? "text-ink-soft" : v > 0 ? "text-pos" : "text-danger");

// One section of the tab: a serif heading with its one "i", an ink rule, then the content.
function Panel({ title, info, children, className = "" }: { title: string; info: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={"flex min-w-0 flex-col gap-3 " + className}>
      <SectionHead info={<InfoTip label={`About ${title.toLowerCase()}`}>{info}</InfoTip>}>{title}</SectionHead>
      <div className="border-t-2 border-ink pt-3">{children}</div>
    </section>
  );
}

// A small squared tag naming what a row is (a filing's kind, FII or DII).
const TAG = "inline-block whitespace-nowrap rounded-sm border border-line px-1.5 text-[13px] leading-5";

const MoreButton = ({ open, n, onClick }: { open: boolean; n: number; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="btn btn-sm mt-3">
    {open ? "Show fewer" : `Show all ${n}`}
  </button>
);

/** Opens the assistant on this company, over the pop-up. */
function AskIntel({ ticker, name }: { ticker: string; name: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-y border-line py-3.5">
      <p className="min-w-0 flex-1 basis-64 text-[15px] leading-snug text-ink">Have a question about {name}? Ask about its figures, stakes, deals or news.</p>
      <button
        type="button"
        onClick={() => openAssistantOn(`company:${slugify(ticker)}`)}
        aria-haspopup="dialog"
        className="btn flex-none"
      >
        <SparkIcon size={16} className="flex-none text-accent" />
        Ask NextResearch Intel Beta
      </button>
    </div>
  );
}

export function IntelligenceView({ ticker, name }: { ticker: string; name: string }) {
  const [data, setData] = useState<IntelligencePayload | null | undefined>(() => cache.get(ticker));
  useEffect(() => {
    if (cache.has(ticker)) return;
    let live = true;
    load(ticker).then((v) => live && setData(v));
    return () => {
      live = false;
    };
  }, [ticker]);

  if (data === undefined)
    return (
      <div className="flex flex-col gap-8">
        <AskIntel ticker={ticker} name={name} />
        <Skeleton />
      </div>
    );
  if (data === null)
    return (
      <div className="flex flex-col gap-8">
        <AskIntel ticker={ticker} name={name} />
        <p className="text-[15px] text-ink-soft">This tab is unavailable right now. Try again shortly.</p>
      </div>
    );

  const side = data.stakes || data.deals?.length;
  const right = data.sector || data.pulse;
  const links = data.platform && (data.platform.ideas.length || data.platform.daily.length || data.platform.ipo);
  return (
    <div className="flex flex-col gap-8">
      <AskIntel ticker={ticker} name={name} />
      <p className="-mt-3 text-[15px] leading-relaxed text-ink-soft">What changed lately in {name} and who is moving money, from the filings, deals, holdings and prices NextResearch tracks.</p>
      <WhatsNew data={data} />
      {(side || right) && (
        <div className={"grid gap-x-14 gap-y-8 " + (side && right ? "md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]" : "")}>
          {side ? <WhoIsBuying stakes={data.stakes} deals={data.deals ?? []} /> : null}
          {right && (
            <div className="flex min-w-0 flex-col gap-8">
              {data.sector && <SectorMoney sector={data.sector} />}
              {data.pulse && <Pulse pulse={data.pulse} ticker={ticker} />}
            </div>
          )}
        </div>
      )}
      {links ? <AcrossNextResearch platform={data.platform!} /> : null}
      <SourceLine bleed>
        From NSE filings and bulk / block deals, quarterly shareholding, NSDL&rsquo;s fortnightly FPI figures and NextResearch&rsquo;s price store.
        {data.failed.length > 0 && " Some parts couldn’t load just now and are left out; reopen the tab to try again."} For research only, not investment advice.
      </SourceLine>
    </div>
  );
}

function WhatsNew({ data }: { data: IntelligencePayload }) {
  const [all, setAll] = useState(false);
  const items = data.timeline;
  const shown = items && !all ? items.slice(0, 6) : items;
  return (
    <Panel
      title="What's new, last 90 days"
      info="Exchange filings (results, orders, deals and stakes, payouts, ratings, management changes), FII and DII bulk and block deals of ₹1 crore or more, and the latest quarter's holding change, newest first. Routine filings are left out. A block deal split across many funds on one day shows as one line."
    >
      {items == null ? (
        <p className="text-[15px] text-ink-soft">Unavailable right now.</p>
      ) : items.length === 0 ? (
        <p className="text-[15px] text-ink-soft">No filings, bulk or block deals or holding changes in the last 90 days.</p>
      ) : (
        <>
          <ul className="divide-y divide-line">
            {shown!.map((it, i) => (
              <li key={`${it.day}-${it.kind}-${i}`} className="flex items-baseline gap-3 py-2.5 first:pt-0 last:pb-0">
                <span className="num w-14 flex-none text-[13px] text-ink-soft">{shortDay(it.day)}</span>
                <span className="min-w-0 flex-1 text-[15px] leading-snug">
                  <span className={TAG + " mr-2 " + (it.tone === "up" ? "text-pos" : it.tone === "down" ? "text-danger" : "text-ink-soft")}>
                    {KIND_LABEL[it.kind]}
                  </span>
                  {it.url ? (
                    <a href={it.url} target="_blank" rel="noopener noreferrer" className="tap-y text-ink hover:text-accent hover:underline">
                      {it.text}
                    </a>
                  ) : (
                    <span className="text-ink">{it.text}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {items.length > 6 && <MoreButton open={all} n={items.length} onClick={() => setAll((v) => !v)} />}
        </>
      )}
      {data.filingsFrom && <p className="mt-3 text-[13px] text-ink-soft">Exchange filings are included from {fmtDay(`${data.filingsFrom}T00:00:00Z`)}; deals and holdings cover the full 90 days.</p>}
    </Panel>
  );
}

function streakLine(s: StakeTrend): string {
  const one = (who: string, n: number) => (n === 0 ? `${who} steady` : `${who} ${n > 0 ? "up" : "down"} ${Math.abs(n) === 1 ? "this quarter" : `${Math.abs(n)} quarters running`}`);
  return [
    s.latest.fii != null && one("FIIs", s.streak.fii),
    s.latest.dii != null && one("DIIs", s.streak.dii),
    // A company with no promoter (most banks) gets no promoter line, not "steady".
    s.latest.promoters != null && one("Promoters", s.streak.promoters),
  ]
    .filter(Boolean)
    .join(" · ");
}

function HoldingRow({ label, color, values, change, tipFor }: { tipFor: ReturnType<typeof useSegmentTip>["tipFor"]; label: string; color: string; values: { quarter: string; v: number | null }[]; change: number | null }) {
  const max = Math.max(0.01, ...values.map((x) => x.v ?? 0));
  const latest = values.at(-1)?.v ?? null;
  return (
    <div className="grid grid-cols-[5rem_minmax(0,1fr)_4rem_3.5rem] items-end gap-2 text-sm">
      <span className="pb-0.5 text-ink-soft">{label}</span>
      <div className="-mx-[1.5px] flex h-7" role="img" aria-label={`${label} holding by quarter: ${values.map((x) => `${quarterShort(x.quarter)} ${x.v ?? "n/a"}%`).join(", ")}`}>
        {values.map((x, i) => (
          // The whole column answers the pointer, not just the bar, with no gap between columns.
          <div key={x.quarter} {...tipFor(`${label}, ${quarterLong(x.quarter)}: ${x.v == null ? "not filed" : `${x.v.toFixed(2)}%`}`)} className="group flex min-w-0 max-w-[19px] flex-1 items-end px-[1.5px]">
            <div className={"w-full " + color + (i === values.length - 1 ? "" : " opacity-45 group-hover:opacity-100")} style={{ height: `${Math.max(6, ((x.v ?? 0) / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <span className="num pb-0.5 text-right text-ink">{latest == null ? "—" : `${latest.toFixed(2)}%`}</span>
      <span className={"num pb-0.5 text-right " + tone(change)}>{change == null ? "" : pts(change)}</span>
    </div>
  );
}

function dealWho(g: DealGroup): string {
  return g.names.length === 1 ? readableName(g.names[0]) : `${g.names.length} ${g.party === "FII" ? "foreign" : "domestic"} funds`;
}

function WhoIsBuying({ stakes, deals }: { stakes: StakeTrend | null; deals: DealGroup[] }) {
  const [all, setAll] = useState(false);
  // One label for all four rows, so a second tap moves it.
  const { tipFor, tipNode } = useSegmentTip();
  const shown = all ? deals : deals.slice(0, 5);
  const q = stakes?.quarters ?? [];
  return (
    <Panel
      title="Who's buying"
      info="Foreign (FII) and domestic institutional (DII) holdings, the promoters' stake and the public's (retail and others) from each quarter's shareholding filing, with the change from the quarter before. Below: this stock's FII and DII bulk and block deals on NSE in the last year, of ₹1 crore or more. NSE lists a client's trades as a bulk deal when they pass 0.5% of the company's shares in a day. NSE doesn't say who a client is, so the side is read from the fund's name. Shares that iShares and some other fund houses moved between their own accounts are left out."
    >
      {stakes && (
        <>
          <p className="mb-3 text-[15px] leading-snug text-ink">{streakLine(stakes)}</p>
          <div className="flex flex-col gap-2">
            <HoldingRow tipFor={tipFor} label="FII" color="bg-fii" values={q.map((x) => ({ quarter: x.quarter, v: x.fii }))} change={stakes.change.fii} />
            <HoldingRow tipFor={tipFor} label="DII" color="bg-dii" values={q.map((x) => ({ quarter: x.quarter, v: x.dii }))} change={stakes.change.dii} />
            {q.some((x) => x.promoters != null) && <HoldingRow tipFor={tipFor} label="Promoters" color="bg-chart" values={q.map((x) => ({ quarter: x.quarter, v: x.promoters }))} change={stakes.change.promoters} />}
            {q.some((x) => x.public != null) && <HoldingRow tipFor={tipFor} label="Public" color="bg-ink-soft" values={q.map((x) => ({ quarter: x.quarter, v: x.public }))} change={stakes.change.public} />}
          </div>
          {tipNode}
          <p className="mt-2 text-[13px] leading-snug text-ink-soft">
            {q.length > 1 ? `Quarters ${quarterLong(q[0].quarter)} to ${quarterLong(stakes.latest.quarter)}` : `${quarterLong(stakes.latest.quarter)} quarter`}. Each row&rsquo;s bars show that holder&rsquo;s own trend; the change is in percentage points vs the quarter before.
          </p>
        </>
      )}
      <div className={stakes ? "mt-4 border-t border-line pt-3" : ""}>
        <h4 className="mb-1.5 text-sm font-semibold text-ink">Bulk and block deals, last 12 months</h4>
        {deals.length === 0 ? (
          <p className="text-sm text-ink-soft">
            {/* Ours to say, not NSE's: a fund whose name we don't recognise (flows/parties.ts) is left out. */}
            We found no FII or DII deal of ₹1 crore or more, matched by name, in NSE&rsquo;s bulk and block deals of the last year. Some fund houses&rsquo; moves between their own accounts aren&rsquo;t counted.
            {/* The stakes above can move a lot with nothing here, which reads as missing data (owner, 1 Jan 2027). */}
            {stakes && " The holdings above can still change without one: when the company issues new shares to investors, or when funds trade in smaller amounts or on BSE."}
          </p>
        ) : (
          <>
            <ul className="divide-y divide-line">
              {shown.map((g) => (
                <li key={`${g.day}-${g.side}-${g.party}`} className="flex items-baseline gap-2.5 py-2 text-sm" title={g.names.map(readableName).join(", ")}>
                  <span className="num w-14 flex-none text-[13px] text-ink-soft">{shortDay(g.day)}</span>
                  <span className={TAG + " flex-none text-ink-soft"}>{g.party}</span>
                  <span className="min-w-0 flex-1 break-words text-ink">{dealWho(g)}</span>
                  <span className={"num flex-none font-semibold " + (g.side === "BUY" ? "text-pos" : "text-danger")}>
                    {g.side === "BUY" ? "Buy" : "Sell"} {croreText(g.valueCr)}
                  </span>
                </li>
              ))}
            </ul>
            {deals.length > 5 && <MoreButton open={all} n={deals.length} onClick={() => setAll((v) => !v)} />}
          </>
        )}
      </div>
    </Panel>
  );
}

function SectorMoney({ sector }: { sector: NonNullable<IntelligencePayload["sector"]> }) {
  const s = sector.series;
  // Inflows above the line, outflows below, each half as tall as its own largest bar needs.
  const up = Math.max(0, ...s.map((x) => x.netCr));
  const down = Math.max(0, ...s.map((x) => -x.netCr));
  const last = s.at(-1)!;
  const { tipFor, tipNode } = useSegmentTip();
  return (
    <Panel
      title={`Sector money: ${sector.name}`}
      info={`Net foreign portfolio (FPI) investment in listed equity of the whole ${sector.name} sector, per fortnight, from NSDL's reports (BSE's sector list). It is the sector's flow, not this company's.`}
    >
      <div className="-mx-[3px] flex h-16 items-stretch" role="img" aria-label={`FPI net flow into ${sector.name} by fortnight: ${s.map((x) => `${x.label} ${croreText(x.netCr)} ${x.netCr >= 0 ? "in" : "out"}`).join(", ")}`}>
        {s.map((x) => (
          <div key={x.periodEnd} {...tipFor(`${x.label}: ${croreText(x.netCr)} ${x.netCr >= 0 ? "in" : "out"}`)} className="group flex min-w-0 flex-1 flex-col px-[3px]">
            <div className="flex items-end" style={{ flex: up || 0.001 }}>{x.netCr > 0 && <div className="w-full bg-pos group-hover:brightness-110" style={{ height: `${Math.max(4, (x.netCr / up) * 100)}%` }} />}</div>
            <div className="h-px bg-line" />
            <div className="flex items-start" style={{ flex: down || 0.001 }}>{x.netCr < 0 && <div className="w-full bg-danger group-hover:brightness-110" style={{ height: `${Math.max(4, (-x.netCr / down) * 100)}%` }} />}</div>
          </div>
        ))}
      </div>
      {tipNode}
      <div className="num mt-1.5 flex justify-between text-[13px] text-ink-soft">
        <span>{s[0].label}</span>
        <span>{last.label}</span>
      </div>
      <p className="mt-2 text-[15px] leading-snug text-ink">
        FPIs {last.netCr >= 0 ? "put" : "took"} <span className={last.netCr >= 0 ? "text-pos" : "text-danger"}>{croreText(last.netCr)}</span> {last.netCr >= 0 ? "into" : "out of"} {sector.name} in {last.label}.
      </p>
    </Panel>
  );
}

function Pulse({ pulse, ticker }: { pulse: NonNullable<IntelligencePayload["pulse"]>; ticker: string }) {
  return (
    <Panel
      title="Technical pulse"
      info="Where the last close sits against its 50- and 200-day averages, and the 14-day RSI (above 70 is usually read as overbought, below 30 oversold). A description of the chart, not a call to buy or sell."
    >
      <ul className="-mt-3 text-[15px]">
        {pulse.rows.map((r) => (
          <li key={r.id} className="flex items-baseline justify-between gap-3 border-b border-line py-2.5">
            <span className="text-ink-soft">
              {r.label}
              {r.value != null && <span className="num ml-1.5 text-ink">{r.id === "rsi14" ? r.value.toFixed(0) : rupees(r.value)}</span>}
            </span>
            <span className={"font-semibold " + (r.tone === "up" ? "text-pos" : r.tone === "down" ? "text-danger" : "text-ink")}>{r.state ?? "—"}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-[13px] text-ink-soft">
        Close of {fmtDay(`${pulse.day}T00:00:00Z`)}.
        {/* Signals is off on phones. */}
        <Link href={`/signals?t=${encodeURIComponent(ticker)}`} className="ml-1 font-semibold text-ink underline underline-offset-2 hover:text-accent max-sm:hidden">
          Test rules on it in Signals (sign-in)
        </Link>
      </p>
    </Panel>
  );
}

function AcrossNextResearch({ platform }: { platform: NonNullable<IntelligencePayload["platform"]> }) {
  const chip = "tap-y inline-flex min-h-8 max-w-full items-center rounded-sm border border-btn px-3 text-[13px] font-medium text-ink transition-colors hover:bg-accent/10";
  return (
    <Panel
      title="Across NextResearch"
      info="Where else this company shows up on NextResearch: the idea screens it passes today, editions of the Daily that carried its news or filings in the last month, and its IPO deck."
    >
      <ul className="flex flex-wrap gap-2 pointer-coarse:gap-y-3">
        {platform.ideas.map((i) => (
          <li key={i.id} className="min-w-0 max-w-full">
            <Link href={`/baskets/ideas/${i.id}`} className={chip} title={i.stat}>
              <span className="min-w-0 truncate">
                Idea screen: {i.title} <span className="text-ink-soft">· {i.stat}</span>
              </span>
            </Link>
          </li>
        ))}
        {platform.daily.slice(0, 4).map((d) => (
          <li key={d.date}>
            <Link href={`/daily/${d.date}#${d.at}`} className={chip}>
              In the Daily · {shortDay(d.date)} · {d.at === "fil" ? "Filings" : "Industries"}
            </Link>
          </li>
        ))}
        {platform.ipo && (
          <li>
            <Link href={`/ipos?ipo=${encodeURIComponent(platform.ipo.slug)}`} className={chip}>
              IPO deck: {platform.ipo.name}
            </Link>
          </li>
        )}
      </ul>
    </Panel>
  );
}

function Skeleton() {
  const bar = "animate-pulse bg-panel-2";
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <p className="text-[15px] text-ink-soft">Loading filings, deals and holdings…</p>
      <div className={bar + " h-40"} />
      <div className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <div className={bar + " h-48"} />
        <div className={bar + " h-48"} />
      </div>
    </div>
  );
}
