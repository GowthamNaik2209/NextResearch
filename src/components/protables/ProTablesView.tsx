"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { track } from "@/lib/analytics";
import { MAX_BASKET_STOCKS } from "@/lib/baskets/limits";
import { ProTag } from "@/components/ProTag";
import { mayUsePro } from "@/lib/plan-client";
import { proNeeded } from "@/lib/plans";
import { buildXlsx } from "@/lib/xlsx";
import { formatMix, isPersonal, mixHref } from "@/lib/mix/mix";
import { AddPicks, MixBar } from "@/components/mix/AddPicks";
import { sortRows } from "@/lib/sort-rows";
import { INDUSTRY_COLUMN, PRO_GROUPS, PRO_METRICS, PRO_METRIC_BY_ID, type ProMetric } from "@/lib/protables/catalogue";
import { DEFAULT_PREF, applyTable, layerRows, nextProSort, phonePref, type ProPref, type ProSort, type ProTableData } from "@/lib/protables/state";
import { formatCell } from "@/lib/protables/format";
import { asOfLine, hasProjection, proTableFileName, proTableSheets } from "@/lib/protables/workbook";
import { useProPref } from "@/lib/protables/pref-store";
import { PROJECTION_DISCLAIMER } from "@/components/baskets/projection-view";
import { StockLink } from "@/components/stock/StockLink";
import { onSignOut } from "@/lib/on-sign-out";
import { pickNotes, type MixPick } from "@/lib/mix/note";
import { ProChips } from "./ProChips";
import { ProMetricPicker } from "./ProMetricPicker";
import { ProPhoneTable } from "./ProPhoneTable";

// Pro tables: every listed covered company in one industry, with the figures the visitor picks as
// columns (docs/superpowers/specs/2026-12-05-pro-tables-design.md). The data comes from
// /api/industry/<slug>/pro, kept per industry for the page visit. A cold industry answers before every
// stock's prices are read (`partial`): the rows show at once and the view asks again every 10 s while
// each answer brings more; after three asks in a row with nothing new (the industry comparison or the
// price statistics can still be in the works for a few minutes) it keeps asking once a minute, for up to 15 minutes. Chips and
// sort are the visitor's one set (pref-store), so switching industry keeps them. With `layer` (the 3D
// map's Compare companies) the table holds only that layer's companies, with their exposure there.
// With `mix` (the picks put together with "+ Add", lib/mix; the page /pro-tables/compare) it holds the
// companies of every pick from /api/pro-tables/mix, with an Industry column first; picks are added and
// taken off above the table, and while the new table is read the last one stays, dimmed.
// On a phone the same table is laid out for a narrow screen (ProPhoneTable): the page scrolls up and
// down, the columns scroll sideways, the chips sit behind a Columns button, and a reader who has not
// changed their set starts with four columns (phonePref).

// The site's phone width, as SignalsGate's.
const PHONE_QUERY = "(max-width: 639px)";
function subscribePhone(onChange: () => void) {
  const mq = window.matchMedia(PHONE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

type Table = ProTableData & { picks?: MixPick[] };
/** What is asked for: its key in the cache and its address. fresh: ask again even when a whole answer is held (the reader's own basket may have changed). */
type Source = { key: string; url: string; fresh: boolean };

const cache = new Map<string, Table>();
// A mix can hold the reader's own baskets or watchlist: dropped at log-out, with any answer still on its way.
let visit = 0;
onSignOut(() => {
  visit++;
  for (const key of [...cache.keys()]) if (key.startsWith("mix|")) cache.delete(key);
});
const RETRY_MS = 10_000;
const MAX_FLAT = 3;
// Past MAX_FLAT asks with nothing new: once a minute, up to 15 more asks.
const SLOW_RETRY_MS = 60_000;
const MAX_SLOW = 15;

/** TooMany: the picks hold more companies than a table of several takes. */
type TooMany = { error: string; picks: MixPick[] };
type Fail = "missing" | "failed" | TooMany;
type Got = { key: string; reload: number; data: Table | null; fail: Fail | null; asking: boolean };

const isTable = (d: Table | Fail): d is Table => typeof d === "object" && "rows" in d;

async function fetchPro({ key, url }: Source, attempt: number): Promise<Table | Fail> {
  const asked = visit;
  try {
    // A retry carries its count so a shared cache's copy of the part-loaded answer isn't served again.
    const r = await fetch(attempt ? `${url}${url.includes("?") ? "&" : "?"}try=${attempt}` : url);
    if (r.status === 404) return "missing";
    if (r.status === 422) return (await r.json()) as TooMany;
    if (!r.ok) return "failed";
    const d = (await r.json()) as Table;
    if (!d || !Array.isArray(d.rows) || !Array.isArray(d.pending)) return "failed";
    if (asked !== visit) return "failed";
    cache.set(key, d);
    return d;
  } catch {
    return "failed";
  }
}

/** How far a part-loaded answer has got: stocks still waiting for prices, and blank cells. */
const progressOf = (d: ProTableData) => ({
  pending: d.pending.length,
  blanks: d.rows.reduce((n, r) => n + Object.values(r.values).filter((v) => v == null).length, 0),
});

function useProTable(source: Source, reload: number): Got {
  const { key, url, fresh } = source;
  const [got, setGot] = useState<Got | null>(null);
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cached = cache.get(key);
    if (cached && !cached.partial && !fresh) return;
    let last = cached ? progressOf(cached) : null;
    let flat = 0;
    const ask = (attempt: number) => {
      void fetchPro({ key, url, fresh }, attempt).then((d) => {
        if (!live) return;
        if (!isTable(d)) {
          if (!cache.has(key) || typeof d === "object") return setGot({ key, reload, data: null, fail: d, asking: false });
          flat++;
        } else {
          const p = progressOf(d);
          flat = last && p.pending >= last.pending && p.blanks >= last.blanks ? flat + 1 : 0;
          last = p;
        }
        const data = cache.get(key)!;
        const asking = data.partial && flat < MAX_FLAT + MAX_SLOW;
        setGot({ key, reload, data, fail: null, asking });
        if (asking) timer = setTimeout(() => ask(attempt + 1), flat < MAX_FLAT ? RETRY_MS : SLOW_RETRY_MS);
      });
    };
    ask(cached?.partial ? 1 : 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key, url, fresh, reload]);
  // Until this table's (or this try's) first answer: what the page visit already holds, if anything.
  if (got?.key === key && got.reload === reload) return got;
  const data = cache.get(key) ?? null;
  return { key, reload, data, fail: null, asking: !data || data.partial };
}

/** Metrics with no figure for any company here. Only from a complete answer: while part-loaded every metric stays pickable. */
function noneHere(d: ProTableData | null): Set<string> {
  const out = new Set<string>();
  if (!d?.rows.length || d.partial) return out;
  for (const m of PRO_METRICS) if (d.rows.every((r) => r.values[m.id] == null)) out.add(m.id);
  return out;
}

const GROUP_NAME = new Map(PRO_GROUPS.map((g) => [g.id, g.name]));
const BTN = "btn flex-none font-semibold";
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const TD = "whitespace-nowrap border-b border-line px-3 py-2 group-hover:bg-panel ";
const TONE = { up: "text-pos", down: "text-danger", soft: "text-ink-soft" } as const;

/** The filter chips that are on, as one string: a change in it means the reader changed the filters. */
const filterKey = (p: ProPref) => p.chips.filter((c) => c.on && PRO_METRIC_BY_ID.get(c.id)?.pass).map((c) => c.id).join(",");

export function ProTablesView({
  slug,
  name,
  layer = null,
  onWholeIndustry,
  allFirst = false,
  stickyTop = 0,
  mix,
  onMix,
}: {
  slug: string;
  name: string;
  layer?: string | null;
  onWholeIndustry?: () => void;
  /** Open with every company showing: the filter chips keep their columns but leave nobody out, until the reader applies them or changes a filter chip (the industry page's "See all"). */
  allFirst?: boolean;
  /** Phones: where the heading row stops as the page scrolls (the site header's height; 0 in the full-screen view). */
  stickyTop?: number;
  /** The picks shown together, in place of one industry (`slug` is then "mix"), and what changing them does. */
  mix?: string[];
  onMix?: (picks: string[]) => void;
}) {
  const phone = useSyncExternalStore(subscribePhone, () => window.matchMedia(PHONE_QUERY).matches, () => false);
  const [chipsOpen, setChipsOpen] = useState(false);
  const [saved, savePref] = useProPref();
  const [unfiltered, setUnfiltered] = useState(allFirst);
  const [reload, setReload] = useState(0);
  const router = useRouter();
  const mixed = mix != null;
  const key = mixed ? `mix|${formatMix(mix)}` : slug;
  const url = mixed ? `/api/pro-tables/mix?${new URLSearchParams({ mix: formatMix(mix) })}` : `/api/industry/${encodeURIComponent(slug)}/pro`;
  const now = useProTable({ key, url, fresh: mixed && isPersonal(mix) }, reload);
  const { fail } = now;
  // A pick added or taken off: the table that was showing stays until the new one is in.
  const [held, setHeld] = useState<Table | null>(null);
  if (mixed && now.data && now.data !== held) setHeld(now.data);
  const waitingMix = mixed && !now.data && !fail && held != null;
  const data = now.data ?? (waitingMix ? held : null);
  const asking = now.asking && !waitingMix;
  // Until the reader changes something, a phone shows its own shorter starting set.
  const pref = useMemo(() => (phone && saved === DEFAULT_PREF ? phonePref(data?.rows ?? []) : saved), [phone, saved, data]);
  const setPref = (p: ProPref) => {
    if (filterKey(p) !== filterKey(pref)) setUnfiltered(false);
    savePref(p);
  };
  const none = useMemo(() => noneHere(data), [data]);
  const inLayer = useMemo(() => layerRows(data?.rows ?? [], layer), [data, layer]);
  const table = useMemo(() => {
    const t = applyTable(inLayer.rows, pref);
    if (!unfiltered || !t.filters.length) return { ...t, waiting: [] as ProMetric[] };
    // Every company, in the same order and with the same columns: the same set minus its filter chips.
    const all = applyTable(inLayer.rows, { chips: pref.chips.filter((c) => !PRO_METRIC_BY_ID.get(c.id)?.pass), sort: pref.sort });
    return { ...t, rows: all.rows, leftOut: 0, noReading: 0, filters: [], waiting: t.filters };
  }, [inLayer, pref, unfiltered]);
  const { columns: chosen, filters, leftOut, noReading, waiting } = table;
  // A mix's Industry column isn't one of the reader's metrics, so sorting by it is kept here, not in their saved set.
  const [byIndustry, setByIndustry] = useState<ProSort | null>(null);
  const sort = mixed && byIndustry ? byIndustry : pref.sort;
  const columns = useMemo(() => (mixed ? [INDUSTRY_COLUMN, ...chosen] : chosen), [mixed, chosen]);
  const rows = useMemo(() => (sort.id === INDUSTRY_COLUMN.id ? sortRows(table.rows, sort, (r) => r.values.industry as string | null) : table.rows), [table, sort]);
  const [exporting, setExporting] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  // Create basket: tick boxes beside the names, then the new-basket page opens with the ticked stocks
  // (nothing is saved here; that page saves it). Kept per industry, so switching industry starts clean.
  const [pick, setPick] = useState<{ slug: string; tickers: string[] } | null>(null);
  const picking = pick?.slug === slug;
  // In a mix the ticks outlive a change of picks, less the companies that went with one.
  const picked = useMemo(() => {
    const here = mixed ? new Set(inLayer.rows.map((r) => r.ticker)) : null;
    return new Set(picking ? pick!.tickers.filter((t) => !here || here.has(t)) : []);
  }, [picking, pick, mixed, inLayer]);
  const full = picked.size >= MAX_BASKET_STOCKS;
  const togglePick = (ticker: string) => {
    if (!picking) return;
    if (picked.has(ticker)) setPick({ slug, tickers: [...picked].filter((t) => t !== ticker) });
    else if (!full) setPick({ slug, tickers: [...picked, ticker] });
  };
  // Every row showing, in the table's order, up to what a basket holds.
  const pickShown = () => setPick({ slug, tickers: [...new Set([...picked, ...rows.map((r) => r.ticker)])].slice(0, MAX_BASKET_STOCKS) });
  const basketHref = `/baskets/new?from=${encodeURIComponent(`pick:${[...picked].join(",")}`)}&src=${encodeURIComponent(mixed ? `mix:${formatMix(mix)}` : slug)}`;

  const download = async () => {
    if (!data || exporting) return;
    setExporting(true);
    setNote(null);
    try {
      if (!(await mayUsePro())) return setNote(proNeeded("Excel downloads are"));
      const sheetName = inLayer.label ? `${data.name}: ${inLayer.label}` : data.name;
      const bytes = buildXlsx(proTableSheets({ name: sheetName, asOf: data.asOf, columns, rows, filters, partial: data.partial }));
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = proTableFileName(inLayer.label && layer ? `${slug}-${layer}` : slug, new Date());
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      track("pro_table_export", { sector: slug, rows: rows.length, cols: columns.length });
    } catch {
      setNote("Couldn’t build the export right now. Try again.");
    } finally {
      setExporting(false);
    }
  };

  const sortBy = (id: string) => {
    if (id === INDUSTRY_COLUMN.id) return setByIndustry(nextProSort(sort, id));
    setByIndustry(null);
    setPref({ chips: pref.chips, sort: nextProSort(sort, id) });
  };
  const head = (id: string, label: string, opts: { m?: ProMetric; left?: boolean; sticky?: boolean }) => {
    // The arrow only on the column the rows are actually sorted by (none when it isn't shown).
    const on = sort.id === id;
    const dir = sort.desc ? "descending" : "ascending";
    return (
      <th
        key={id}
        scope="col"
        aria-sort={on ? dir : "none"}
        className={
          "sticky top-0 whitespace-nowrap border-b border-ink bg-bg p-0 align-bottom text-[13px] " +
          (on ? "font-bold text-ink " : "font-medium text-ink-soft ") +
          (opts.left ? "text-left " : "text-right ") +
          (opts.sticky ? "left-0 z-[3] min-w-[210px] max-w-[230px] border-r border-r-line" : "z-[2]")
        }
      >
        <button
          type="button"
          onClick={() => sortBy(id)}
          title={`${opts.m ? `${opts.m.note} ` : ""}${on ? "Tap again to flip the order." : "Tap to sort."}`}
          className={"block min-h-11 w-full px-3 py-1.5 leading-tight hover:text-ink " + (opts.left ? "text-left" : "text-right")}
        >
          {label}
          {on && <span aria-hidden>{sort.desc ? " ▼" : " ▲"}</span>}
          {opts.m && opts.m !== INDUSTRY_COLUMN && <span className="block text-[13px] font-normal text-ink-soft">{GROUP_NAME.get(opts.m.group)}</span>}
        </button>
      </th>
    );
  };

  const total = inLayer.rows.length;
  const tooMany = typeof fail === "object" ? fail : null;
  const picks = (tooMany?.picks ?? now.data?.picks ?? held?.picks ?? []) as MixPick[];
  const notes = pickNotes(tooMany?.picks ?? now.data?.picks ?? []);
  const still = waitingMix
    ? "Updating the table…"
    : data?.partial
    ? asking
      ? data.pending.length
        ? `Still loading prices for ${plural(data.pending.length, "company", "companies")}…`
        : "Still loading some readings…"
      : "Some readings are still loading. Open the table again in a few minutes for the rest."
    : null;

  return (
    // Fills the full view's body (min-h-0 down the chain, so nothing grows with the table): the table
    // box takes the height left over, at least 260 px, and scrolls both ways itself, which keeps the
    // header row and the company column fixed.
    <div className={phone ? "flex flex-col gap-3" : "flex min-h-0 flex-1 flex-col gap-3"}>
      {mixed && (
        <div className="flex flex-col gap-1.5">
          <MixBar tool="pro" lead="Comparing" picks={mix} names={new Map(picks.map((p) => [p.id, p.name]))} known={now.data?.rows.map((r) => r.ticker)} onChange={(p) => onMix?.(p)} />
          {notes.map((n) => (
            <p key={n} role="status" className="text-[13px] leading-snug text-ink-soft">
              {n}
            </p>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
        <ProMetricPicker pref={pref} onChange={setPref} none={none} className={BTN} />
        {phone && (
          <button type="button" aria-expanded={chipsOpen} aria-controls="pro-chips" onClick={() => setChipsOpen((o) => !o)} className={BTN}>
            Columns ({chosen.length})
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setByIndustry(null);
            setPref(DEFAULT_PREF);
          }}
          title="Back to the starting set of columns and sort"
          className={BTN}
        >
          Reset
        </button>
        <span className="inline-flex items-center gap-1.5">
          <button type="button" onClick={download} disabled={!data || exporting} className={BTN}>
            {exporting ? "Exporting…" : "Download Excel"}
          </button>
          <ProTag what="Excel downloads" />
        </span>
        {data && total > 0 && !picking && (
          <button type="button" onClick={() => setPick({ slug, tickers: [] })} title="Tick companies in the table, then open them as a new basket" className={BTN}>
            Create basket
          </button>
        )}
        {!mixed && !layer && data && total > 0 && (
          <AddPicks tool="pro" current={[`industry:${slug}`]} known={data.rows.map((r) => r.ticker)} onAdd={(id) => router.push(mixHref([`industry:${slug}`, id]))} label="+ Add industry or stock" className={BTN} />
        )}
        {layer && onWholeIndustry && (
          <button type="button" onClick={onWholeIndustry} title={`Every listed covered company in ${name}`} className={BTN}>
            Whole industry
          </button>
        )}
        {data && (
          <p className="text-[13px] leading-snug text-ink-soft">
            Showing <b className="font-semibold text-ink">{rows.length}</b> of {plural(total, "covered company", "covered companies")}
            {inLayer.label && (
              <>
                {" in the "}
                <b className="font-semibold text-ink">{inLayer.label}</b> layer
              </>
            )}
            {filters.length > 0 && (
              <>
                {" · "}
                <b className="font-semibold text-ink">{leftOut}</b> left out by {filters.map((m) => `⏷ ${m.label}`).join(" + ")}
                {noReading > 0 && ` (${noReading} ${noReading === 1 ? "has" : "have"} no reading)`}
              </>
            )}
            {` · ${plural(columns.length, "column", "columns")}`}
            {waiting.length > 0 && (
              <>
                {` · ${waiting.map((m) => `⏷ ${m.label}`).join(" + ")} not applied `}
                <button type="button" onClick={() => setUnfiltered(false)} className="tap-y font-semibold text-ink underline decoration-1 underline-offset-4 hover:text-accent">
                  Apply
                </button>
              </>
            )}
          </p>
        )}
      </div>
      {note && (
        <p role="status" className="text-[13px] text-danger">
          {note}
        </p>
      )}
      {picking && (
        <div role="group" aria-label="Create a basket from this table" className="flex flex-wrap items-center gap-x-2.5 gap-y-2 border-y border-line bg-panel px-3 py-2">
          <p role="status" className="mr-auto text-sm text-ink">
            <b className="font-semibold">{picked.size}</b> picked
            <span className="text-ink-soft">
              {picked.size === 0 ? " · tick the companies you want" : full ? ` · a basket holds up to ${MAX_BASKET_STOCKS}` : ""}
            </span>
          </p>
          <button type="button" onClick={pickShown} disabled={rows.length === 0 || rows.every((r) => picked.has(r.ticker)) || full} className={BTN + " btn-sm"}>
            Pick all showing
          </button>
          {picked.size > 0 && (
            <button type="button" onClick={() => setPick({ slug, tickers: [] })} className={BTN + " btn-sm"}>
              Clear
            </button>
          )}
          <button type="button" onClick={() => setPick(null)} className={BTN + " btn-sm"}>
            Cancel
          </button>
          {picked.size > 0 ? (
            <Link href={basketHref} onClick={() => track("pro_table_basket", { sector: slug, stocks: picked.size })} className="btn btn-sm flex-none bg-gold font-semibold text-black hover:bg-gold/85">
              Create basket ({picked.size})
            </Link>
          ) : (
            <span aria-disabled className="btn btn-sm flex-none cursor-not-allowed font-semibold opacity-50">
              Create basket
            </span>
          )}
        </div>
      )}
      {phone ? (
        chipsOpen && (
          <div id="pro-chips" className="flex flex-col gap-2">
            <p className="text-[13px] leading-snug text-ink-soft">Tap a chip to show or hide its column. Hold and drag a chip to move it.</p>
            <ProChips pref={pref} onChange={setPref} />
          </div>
        )
      ) : (
        <ProChips pref={pref} onChange={setPref} />
      )}
      {still && (
        <p role="status" className="text-[13px] text-ink-soft">
          {still}
        </p>
      )}

      {phone && data && total > 0 && (
        <>
          {columns.length > 2 && (
            <p className="-mb-1 flex items-center justify-between gap-3 text-[13px] text-ink-soft">
              <span>Swipe the table sideways for more columns</span>
              <span aria-hidden className="text-base leading-none text-ink">
                &rarr;
              </span>
            </p>
          )}
          <ProPhoneTable
            key={slug}
            rows={rows}
            columns={columns}
            sort={sort}
            onSort={sortBy}
            stickyTop={stickyTop}
            pick={picking ? { picked, toggle: togglePick, full } : undefined}
            empty={`No covered company passes every filter (${filters.map((m) => `⏷ ${m.label}`).join(" + ")}). Open Columns and hide a ⏷ chip to see more.`}
          />
        </>
      )}
      {/* Keyed by industry, so switching starts the box at the top left. */}
      {!(phone && data && total > 0) && (
      <div key={slug} aria-busy={waitingMix || undefined} className={(waitingMix ? "opacity-60 " : "") + "relative border-b border-line bg-bg " + (phone ? "" : "min-h-[260px] flex-1 basis-0 overflow-auto overscroll-contain")}>
        {!data ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 p-6 text-center text-sm text-ink-soft">
            {tooMany ? (
              tooMany.error
            ) : fail === "missing" ? (
              "There is no Pro table for this page."
            ) : fail ? (
              <>
                <span>The table couldn’t load right now.</span>
                <button type="button" onClick={() => setReload((n) => n + 1)} className={BTN}>
                  Try again
                </button>
              </>
            ) : (
              (mixed ? "Loading the companies…" : `Loading ${name}’s covered companies…`)
            )}
          </div>
        ) : total === 0 ? (
          <p className="p-6 text-center text-sm text-ink-soft">
            {mixed ? "None of these picks has a company to show. Add another above." : layer ? "No listed covered companies in this layer. Whole industry shows the rest." : "No listed covered companies in this industry yet."}
          </p>
        ) : (
          <table className="min-w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {head("name", "Company", { left: true, sticky: true })}
                {columns.map((m) => head(m.id, `${m.pass ? "⏷ " : ""}${m.label}`, { m, left: m.format === "text" }))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.ticker} className="group">
                  <td className={TD + "sticky left-0 z-[1] border-r border-r-line bg-bg text-left " + (picking ? "min-w-[250px] max-w-[270px]" : "min-w-[210px] max-w-[230px]")}>
                    <div className="flex items-center gap-2.5">
                      {picking && (
                        <input
                          type="checkbox"
                          checked={picked.has(r.ticker)}
                          disabled={full && !picked.has(r.ticker)}
                          onChange={() => togglePick(r.ticker)}
                          aria-label={`Pick ${r.name} for the basket`}
                          className="size-[18px] flex-none cursor-pointer accent-[var(--accent)] disabled:cursor-not-allowed"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <StockLink ticker={r.ticker} title={r.name} className="block truncate font-semibold text-ink hover:text-accent hover:underline">
                          {r.name}
                        </StockLink>
                        <span className="block truncate text-[13px] text-ink-soft" title={`${r.ticker} · ${r.layer}`}>
                          {r.ticker}
                          {r.layer && ` · ${r.layer}`}
                        </span>
                      </div>
                    </div>
                  </td>
                  {columns.map((m) => {
                    const v = r.values[m.id] ?? null;
                    const c = formatCell(m, v);
                    // A figure from a latest year the site flags (a one-off, a merger, a business mix): shown, marked ⚠, with the note.
                    const flag = v != null ? r.flag?.[m.id] : undefined;
                    return (
                      <td
                        key={m.id}
                        title={v == null ? r.why[m.id] ?? "No figure" : flag ? `Note: ${flag}` : m === INDUSTRY_COLUMN ? String(v) : undefined}
                        className={TD + (m.format === "text" ? "text-left " : "num text-right ") + (m === INDUSTRY_COLUMN ? "max-w-[220px] truncate " : "") + (c.tone ? TONE[c.tone] : "")}
                      >
                        {flag && (
                          <span aria-hidden className="mr-1 text-amber-ink">
                            ⚠
                          </span>
                        )}
                        {c.text}
                        {flag && <span className="sr-only"> (note: {flag})</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={columns.length + 1} className="px-3 py-3 text-left text-ink-soft">
                    No covered company passes every filter ({filters.map((m) => `⏷ ${m.label}`).join(" + ")}). Hide a ⏷ chip to see more.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
      )}

      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px] leading-snug text-ink-soft">
        <span>
          {data
            ? `${asOfLine(data.asOf)}. Price and technical readings are on the last close.${hasProjection(columns) ? ` ${PROJECTION_DISCLAIMER}` : ""}`
            : " "}
        </span>
        <span>{phone ? "Tap a company for its pop-up. Tap a ⚠ figure or a dotted blank to read its note." : "Scroll sideways for more columns · tap a name for its pop-up"}</span>
      </div>
    </div>
  );
}

