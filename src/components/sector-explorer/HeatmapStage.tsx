"use client";

import { useEffect, useRef, useState } from "react";
import { companyLinkKey, parseCrore, type SectorWithSlug } from "@/lib/sector-content/core";
import type { ChartRange } from "@/lib/live/yahoo";
import { forgetSeries, industrySeriesKey, loadSeries } from "@/components/baskets/series";
import { HeatLegend, heatFmt, heatScale, heatStyle } from "@/components/charts/Heatmap";
import { collapsesOnPhones, PHONE_GROUP_SIZE, phoneVisible } from "./heatmap-collapse";
import { pts, rankByHistory, type Combined, type Episodes } from "./macro";

// The explorer's stage for a sector drawn as a heatmap instead of a 3D model (stage: "heatmap", the
// an index page): every stock as a tile, grouped by the sector's zones (NSE's industries), coloured by
// its price change over the period picked. It reads the industry basket's own backtest (the same
// request and cache as the basket page and the overview's heatmap), so the figures agree. Picking
// an industry lifts its group to the top, fades the rest and re-scales the colours to its own
// spread. With what-if scenarios picked (several combine) it has two more views: Impact, each
// stock's net reading, and History, each stock's actual move against the index over the scenarios'
// past episodes. A tile opens the stock in the explorer's panel, where the stock pop-up is one tap
// away, as on the 3D maps.

type Range = ChartRange | "1D";

const RANGES: { id: Range; long: string }[] = [
  { id: "1D", long: "latest trading day" },
  { id: "1M", long: "past month" },
  { id: "6M", long: "past 6 months" },
  { id: "1Y", long: "past year" },
  { id: "3Y", long: "past 3 years" },
];

type View = "returns" | "impact" | "history";
const VIEWS: { id: View; label: string }[] = [
  { id: "returns", label: "Returns" },
  { id: "impact", label: "Impact" },
  { id: "history", label: "History" },
];
const netWord = (n: number) => (n > 0 ? "Tailwind" : n < 0 ? "Headwind" : "Mixed");
const netStrength = (n: number) => (Math.abs(n) >= 3 ? "High" : Math.abs(n) === 2 ? "Medium" : "Low");

type Stock = { key: string; ticker: string; name: string; mcapCr: number | null };
type Group = { id: string; label: string; color: string; stocks: Stock[] };

export function HeatmapStage({
  sector,
  indexName,
  zoneId,
  hoverZoneId,
  combined,
  episodes,
  supplierKey,
  onPickZone,
  onPickStock,
}: {
  sector: SectorWithSlug;
  /** The index the history view measures against (the Nifty 50, or the page's own index). */
  indexName: string;
  zoneId: string | null;
  hoverZoneId: string | null;
  /** The picked scenarios' net readings; null with none picked. */
  combined: Combined | null;
  episodes: Episodes;
  supplierKey: string | null;
  onPickZone: (id: string | null) => void;
  onPickStock: (zoneId: string, key: string) => void;
}) {
  const [range, setRange] = useState<Range>("1D");
  // Impact is what a pick is about, so it is the view while scenarios are picked (until changed).
  const [chosenView, setView] = useState<View>("impact");
  const view: View = combined ? chosenView : "returns";
  // Phones, big indices: the groups someone has opened with "Show all N". It belongs to the view it
  // was opened in, so changing the view collapses them again.
  const [opened, setOpened] = useState<{ view: View; ids: string[] }>({ view: "returns", ids: [] });
  // Any change of view collapses them all again (adjusted while rendering, so there is no stale frame).
  if (opened.view !== view) setOpened({ view, ids: [] });
  const openIds = opened.view === view ? opened.ids : [];
  // A newly picked industry moves to the top: bring the top into view.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (zoneId) scrollRef.current?.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [zoneId]);
  // "Show fewer" on a phone: the group just collapsed, its header brought back into view (it was far
  // above after reading the whole group), once the shorter group is drawn.
  const [collapsed, setCollapsed] = useState<{ id: string } | null>(null);
  useEffect(() => {
    if (!collapsed) return;
    const head = scrollRef.current?.querySelector(`[data-group="${CSS.escape(collapsed.id)}"] .heat-group-head`);
    head?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [collapsed]);
  const [got, setGot] = useState<{ range: Range; ret: Map<string, number>; pending: Set<string>; dayOf?: string } | "error" | null>(null);
  // A cold backtest answers before every stock's prices are in (`pending`): those tiles keep their
  // placeholder, and it is asked again a few times until they arrive.
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const key = industrySeriesKey(sector.slug);
    // 1D is each stock's move on the latest trading day, which the 1M backtest carries (daily closes).
    const span = range === "1D" ? "1M" : range;
    loadSeries(key, span).then((l) => {
      if (!live) return;
      if (l.status !== "ok") return setGot("error");
      const ret = range === "1D" ? new Map(Object.entries(l.data.day ?? {})) : new Map((l.data.holdings ?? []).map((h) => [h.ticker, h.ret]));
      const pending = new Set(l.data.pending ?? []);
      setGot({ range, ret, pending, dayOf: l.data.dayOf });
      // The server keeps a part-loaded answer up to a minute, so keep asking for about two.
      if (pending.size && retry < 12)
        timer = setTimeout(() => {
          forgetSeries(key, span);
          setRetry((n) => n + 1);
        }, 10_000);
    });
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [sector.slug, range, retry]);

  const loading = got == null || (got !== "error" && got.range !== range);
  const ret = got && got !== "error" && !loading ? got.ret : new Map<string, number>();
  const pendingSet = got && got !== "error" && !loading ? got.pending : new Set<string>();
  const dayOf = got && got !== "error" ? got.dayOf : undefined;
  // "over the past year", or for 1D the day itself: "on 28 Oct (close)".
  const period =
    range === "1D" && dayOf
      ? `on ${new Date(`${dayOf}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })} (close)`
      : `over the ${RANGES.find((r) => r.id === range)!.long}`;

  const groups: Group[] = sector.zones.map((z) => ({
    id: z.id,
    label: z.label,
    color: z.color,
    stocks: z.suppliers
      .map(companyLinkKey)
      .flatMap((key) => {
        const s = sector.suppliers[key];
        return s?.listed && s.f?.ticker ? [{ key, ticker: s.f.ticker, name: s.name, mcapCr: parseCrore(s.f.mcap) }] : [];
      })
      .sort((a, b) => (b.mcapCr ?? -1) - (a.mcapCr ?? -1)),
  }));
  // The picked industry leads; the rest keep the authored order.
  const ordered = zoneId ? [...groups.filter((g) => g.id === zoneId), ...groups.filter((g) => g.id !== zoneId)] : groups;
  const picked = zoneId ? groups.find((g) => g.id === zoneId) ?? null : null;

  // Bigger companies take bigger tiles, against the whole index's median market cap.
  const caps = groups.flatMap((g) => g.stocks.flatMap((s) => (s.mcapCr ? [s.mcapCr] : []))).sort((a, b) => a - b);
  const median = caps.length ? caps[Math.floor(caps.length / 2)] : 0;
  const sizeOf = (c: number | null) => (!c || !median ? 1 : c >= median * 4 ? 3 : c >= median * 1.6 ? 2 : 1);
  // Grid cells a tile of each size takes (explorer.css: s2 spans two columns, s3 two by two).
  const CELLS = { 1: 1, 2: 2, 3: 4 } as const;

  const history = new Map(episodes.status === "ok" ? rankByHistory(sector, episodes.list).map((r) => [r.key, r.vsIndex]) : []);
  const netOf = (s: Stock) => combined?.stocks.get(s.key) ?? null;
  const valueOf = (s: Stock) => (view === "impact" ? netOf(s) : view === "history" ? (history.get(s.key) ?? null) : (ret.get(s.ticker) ?? null));
  // Impact on a tile: an arrow and its strength ("▲ High"), short enough for the smallest tile.
  const fmt = (v: number) => (view === "impact" ? (v ? `${v > 0 ? "▲" : "▼"} ${netStrength(v)}` : "Mixed") : view === "history" ? pts(v) : heatFmt(v));
  // Re-heatmapped: with an industry picked the colours span that industry's own moves.
  const scale = view === "impact" ? 3 : heatScale((picked ? picked.stocks : groups.flatMap((g) => g.stocks)).map(valueOf));
  const busy = view === "returns" ? loading : view === "history" ? episodes.status === "loading" : false;
  const avg = (g: Group) => {
    const v = g.stocks.map(valueOf).filter((x): x is number => x != null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  const all = groups.flatMap((g) => g.stocks);
  const known = all.filter((s) => valueOf(s) != null);
  const collapses = collapsesOnPhones(all.map((s) => s.key));
  const byKey = new Map(all.map((s) => [s.key, s]));
  const up = known.filter((s) => valueOf(s)! > 0).length;

  return (
    <div className="heat-stage-inner" ref={scrollRef}>
      <div className="heat-top">
        <p className="heat-summary">
          {view === "impact" ? (
            (() => {
              const nets = all.map(netOf).filter((x): x is number => x != null);
              return (
                <>
                  Under the picks: <b>{nets.filter((x) => x > 0).length} tailwind</b>,{" "}
                  <b>{nets.filter((x) => x < 0).length} headwind</b>, {all.length - nets.filter((x) => x !== 0).length} untouched or mixed.
                </>
              );
            })()
          ) : view === "history" ? (
            episodes.status === "ok" ? (
              <>
                Each stock against the {indexName} in {episodes.list.length === 1 ? episodes.list[0].label : `${episodes.list.length} past episodes, averaged`}.
              </>
            ) : episodes.status === "loading" ? (
              "Replaying the past episodes…"
            ) : episodes.status === "error" ? (
              "The past episodes couldn’t load right now. Try again in a moment."
            ) : (
              "Nothing to replay: what’s picked has no fair past episode."
            )
          ) : got === "error" ? (
            "The prices couldn’t load right now. Try again in a moment."
          ) : loading ? (
            `Loading the ${sector.name} stocks…`
          ) : picked ? (
            <>
              <b>{picked.label}</b>: {picked.stocks.filter((s) => (valueOf(s) ?? 0) > 0).length} of {picked.stocks.length} up {period}
              {avg(picked) != null && <> · average {heatFmt(avg(picked)!)}</>}
            </>
          ) : (
            <>
              <b>
                {up} of {known.length}
              </b>{" "}
              {sector.name} stocks are up {period}.{pendingSet.size > 0 && ` ${pendingSet.size} still loading.`}
              {/* The period is said once, in the sentence before. */}
              {all.length - known.length - pendingSet.size > 0 && ` ${all.length - known.length - pendingSet.size} without prices (shown —).`}
            </>
          )}
        </p>
        <div className="heat-switches">
          {combined && (
            <div role="group" aria-label="Colour by" className="heat-ranges">
              {VIEWS.map((v) => (
                <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => setView(v.id)}>
                  {v.label}
                </button>
              ))}
            </div>
          )}
          {view === "returns" && (
            <div role="group" aria-label="Period" className="heat-ranges">
              {RANGES.map((r) => (
                <button key={r.id} type="button" aria-pressed={range === r.id} onClick={() => setRange(r.id)}>
                  {r.id}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* "big": an index that collapses on phones (the Nifty 50 doesn't), whose long names hyphenate. */}
      <div className={"heat-groups" + (collapses ? " big" : "")}>
        {ordered.map((g) => {
          const zoneNet = combined?.zones.get(g.id);
          const touched = zoneNet != null || g.stocks.some((s) => netOf(s));
          const dim = (zoneId && g.id !== zoneId) || (combined && view !== "history" && !touched && !zoneId);
          const a = view === "impact" ? null : avg(g);
          // Phones only (max-sm:hidden), and only for the big indices: the tiles outside the few shown.
          const phoneKeep = collapses && g.stocks.length > PHONE_GROUP_SIZE && !openIds.includes(g.id)
            ? phoneVisible(g.stocks, view, (k) => valueOf(byKey.get(k)!), (k) => combined?.own.has(k) ?? false, g.id === zoneId ? supplierKey : null, (k) => CELLS[sizeOf(byKey.get(k)!.mcapCr)])
            : null;
          const canCollapse = collapses && g.stocks.length > PHONE_GROUP_SIZE;
          const isOpen = openIds.includes(g.id);
          return (
            <section
              key={g.id}
              data-group={g.id}
              className={"heat-group" + (dim ? " dim" : "") + (g.id === zoneId ? " picked" : "") + (hoverZoneId === g.id ? " hover" : "")}
              style={{ ["--zc" as string]: g.color } as React.CSSProperties}
            >
              <button type="button" className="heat-group-head" aria-pressed={g.id === zoneId} onClick={() => onPickZone(g.id === zoneId ? null : g.id)}>
                <span className="dot" aria-hidden />
                <span className="name">
                  {g.label} <span className="count">· {g.stocks.length}</span>
                </span>
                {/* History colours by what happened, so the scenario's reading stays out of it. */}
                {zoneNet != null && view !== "history" && (
                  <span className={"scn-tag " + (zoneNet > 0 ? "tailwind" : zoneNet < 0 ? "headwind" : "mixed")}>
                    {netWord(zoneNet)}
                    {zoneNet ? ` · ${netStrength(zoneNet)}` : ""}
                  </span>
                )}
                {a != null && !busy && <span className="avg">{fmt(a)}</span>}
              </button>
              <ul className="heat-grid" aria-label={`${g.label} stocks`}>
                {g.stocks.map((s) => {
                  const v = valueOf(s);
                  const net = netOf(s);
                  const waiting = view === "returns" ? loading || pendingSet.has(s.ticker) : busy;
                  const size = sizeOf(s.mcapCr);
                  const title =
                    view === "impact"
                      ? `${s.name}: ${v ? `${netWord(v).toLowerCase()} (${netStrength(v).toLowerCase()})` : "not directly touched"} under the picked scenarios`
                      : view === "history"
                        ? v != null
                          ? `${s.name}: ${pts(v)} against the ${indexName} in the past episodes`
                          : waiting
                            ? s.name
                            : `${s.name}: not trading in the past episodes`
                        : v != null
                          ? `${s.name}: ${heatFmt(v)} ${period}`
                          : waiting
                            ? `${s.name}: prices loading`
                            : `${s.name}: no prices ${period}`;
                  return (
                    <li key={s.key} className={"s" + size + (phoneKeep && !phoneKeep.has(s.key) ? " max-sm:hidden" : "")}>
                      <button
                        type="button"
                        title={title}
                        aria-pressed={g.id === zoneId && supplierKey === s.key}
                        className={"heat-tile" + (view === "returns" && net ? (net > 0 ? " tailwind" : " headwind") : "")}
                        style={heatStyle(v, scale)}
                        onClick={() => onPickStock(g.id, s.key)}
                      >
                        <span className="nm">{s.name}</span>
                        <span className="v">
                          {view === "impact" ? (
                            v != null ? fmt(v) : <span className="na">—</span>
                          ) : v != null ? (
                            fmt(v)
                          ) : waiting ? (
                            <span aria-label="Loading" className="sk" />
                          ) : (
                            <span className="na">—</span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {canCollapse && (
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => {
                    setOpened({ view, ids: isOpen ? openIds.filter((id) => id !== g.id) : [...openIds, g.id] });
                    if (isOpen) setCollapsed({ id: g.id });
                  }}
                  className="mt-2 hidden min-h-9 w-full items-center justify-center rounded-full border border-accent bg-transparent px-3 text-xs font-semibold text-ink-soft hover:text-ink max-sm:flex"
                >
                  {isOpen ? "Show fewer" : `Show all ${g.stocks.length}`}
                </button>
              )}
            </section>
          );
        })}
      </div>
      <div className="heat-foot">
        {view === "impact" ? (
          <p className="heat-note">Green tailwind, red headwind, deeper = stronger (summed over the picked scenarios) · tap a tile for the stock</p>
        ) : view === "history" ? (
          <HeatLegend scale={scale} format={pts} note={`Against the ${indexName} · tap a tile for the stock`} />
        ) : (
          <HeatLegend scale={scale} note={picked ? `Colours span ${picked.label} only · tap a tile for the stock` : "Bigger tile = bigger company · tap a tile for the stock"} />
        )}
      </div>
    </div>
  );
}
