"use client";

import { useEffect, useMemo, useState } from "react";
import { track } from "@/lib/analytics";
import { buildXlsx } from "@/lib/xlsx";
import { PRO_GROUPS, PRO_METRICS, type ProMetric } from "@/lib/protables/catalogue";
import { DEFAULT_PREF, applyTable, layerRows, nextProSort, type ProTableData } from "@/lib/protables/state";
import { formatCell } from "@/lib/protables/format";
import { asOfLine, hasProjection, proTableFileName, proTableSheets } from "@/lib/protables/workbook";
import { useProPref } from "@/lib/protables/pref-store";
import { PROJECTION_DISCLAIMER } from "@/components/baskets/projection-view";
import { StockLink } from "@/components/stock/StockLink";
import { ProChips } from "./ProChips";
import { ProMetricPicker } from "./ProMetricPicker";

// Pro tables: every listed covered company in one industry, with the figures the visitor picks as
// columns (docs/superpowers/specs/2026-12-05-pro-tables-design.md). The data comes from
// /api/industry/<slug>/pro, kept per industry for the page visit. A cold industry answers before every
// stock's prices are read (`partial`): the rows show at once and the view asks again every 10 s while
// each answer brings more; after three asks in a row with nothing new (the industry comparison or the
// price statistics can still be in the works for a few minutes) it keeps asking once a minute, for up to 15 minutes. Chips and
// sort are the visitor's one set (pref-store), so switching industry keeps them. With `layer` (the 3D
// map's Compare companies) the table holds only that layer's companies, with their exposure there.

const cache = new Map<string, ProTableData>();
const RETRY_MS = 10_000;
const MAX_FLAT = 3;
// Past MAX_FLAT asks with nothing new: once a minute, up to 15 more asks.
const SLOW_RETRY_MS = 60_000;
const MAX_SLOW = 15;

type Fail = "missing" | "failed";
type Got = { slug: string; reload: number; data: ProTableData | null; fail: Fail | null; asking: boolean };

async function fetchPro(slug: string, attempt: number): Promise<ProTableData | Fail> {
  try {
    // A retry carries its count so a shared cache's copy of the part-loaded answer isn't served again.
    const r = await fetch(`/api/industry/${encodeURIComponent(slug)}/pro${attempt ? `?try=${attempt}` : ""}`);
    if (r.status === 404) return "missing";
    if (!r.ok) return "failed";
    const d = (await r.json()) as ProTableData;
    if (!d || !Array.isArray(d.rows) || !Array.isArray(d.pending)) return "failed";
    cache.set(slug, d);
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

function useProTable(slug: string, reload: number): Got {
  const [got, setGot] = useState<Got | null>(null);
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cached = cache.get(slug);
    if (cached && !cached.partial) return;
    let last = cached ? progressOf(cached) : null;
    let flat = 0;
    const ask = (attempt: number) => {
      void fetchPro(slug, attempt).then((d) => {
        if (!live) return;
        if (typeof d === "string") {
          if (!cache.has(slug)) return setGot({ slug, reload, data: null, fail: d, asking: false });
          flat++;
        } else {
          const p = progressOf(d);
          flat = last && p.pending >= last.pending && p.blanks >= last.blanks ? flat + 1 : 0;
          last = p;
        }
        const data = cache.get(slug)!;
        const asking = data.partial && flat < MAX_FLAT + MAX_SLOW;
        setGot({ slug, reload, data, fail: null, asking });
        if (asking) timer = setTimeout(() => ask(attempt + 1), flat < MAX_FLAT ? RETRY_MS : SLOW_RETRY_MS);
      });
    };
    ask(cached ? 1 : 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [slug, reload]);
  // Until this industry's (or this try's) first answer: what the page visit already holds, if anything.
  if (got?.slug === slug && got.reload === reload) return got;
  const data = cache.get(slug) ?? null;
  return { slug, reload, data, fail: null, asking: !data || data.partial };
}

/** Metrics with no figure for any company here. Only from a complete answer: while part-loaded every metric stays pickable. */
function noneHere(d: ProTableData | null): Set<string> {
  const out = new Set<string>();
  if (!d?.rows.length || d.partial) return out;
  for (const m of PRO_METRICS) if (d.rows.every((r) => r.values[m.id] == null)) out.add(m.id);
  return out;
}

const GROUP_NAME = new Map(PRO_GROUPS.map((g) => [g.id, g.name]));
const btn = "inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 text-[13px] transition disabled:opacity-50 pointer-coarse:min-h-10 ";
const BTN_PRIMARY = btn + "border-accent bg-accent font-semibold text-bg hover:opacity-90";
const BTN = btn + "border-btn bg-panel-2 font-semibold text-ink hover:bg-accent/10";
const BTN_QUIET = btn + "border-btn font-normal text-ink-soft hover:bg-accent/10 hover:text-ink";
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const TD = "whitespace-nowrap border-b border-line/60 px-2.5 py-1.5 group-hover:bg-[color-mix(in_srgb,var(--accent)_6%,var(--panel))] ";
const TONE = { up: "text-pos", down: "text-danger", soft: "text-ink-soft" } as const;

export function ProTablesView({ slug, name, layer = null, onWholeIndustry }: { slug: string; name: string; layer?: string | null; onWholeIndustry?: () => void }) {
  const [pref, setPref] = useProPref();
  const [reload, setReload] = useState(0);
  const { data, fail, asking } = useProTable(slug, reload);
  const none = useMemo(() => noneHere(data), [data]);
  const inLayer = useMemo(() => layerRows(data?.rows ?? [], layer), [data, layer]);
  const table = useMemo(() => applyTable(inLayer.rows, pref), [inLayer, pref]);
  const { rows, columns, filters, leftOut, noReading } = table;
  const [exporting, setExporting] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const download = () => {
    if (!data || exporting) return;
    setExporting(true);
    setNote(null);
    try {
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

  const sortBy = (id: string) => setPref({ chips: pref.chips, sort: nextProSort(pref.sort, id) });
  const head = (id: string, label: string, opts: { m?: ProMetric; left?: boolean; sticky?: boolean }) => {
    // The arrow only on the column the rows are actually sorted by (none when it isn't shown).
    const on = pref.sort.id === id;
    const dir = pref.sort.desc ? "descending" : "ascending";
    return (
      <th
        key={id}
        scope="col"
        aria-sort={on ? dir : "none"}
        className={
          "sticky top-0 whitespace-nowrap border-b border-line bg-panel-2 p-0 text-[10px] font-semibold uppercase tracking-[0.08em] " +
          (on ? "text-ink " : "text-ink-soft ") +
          (opts.left ? "text-left " : "text-right ") +
          (opts.sticky ? "left-0 z-[3] min-w-[210px] max-w-[230px] border-r" : "z-[2]")
        }
      >
        <button
          type="button"
          onClick={() => sortBy(id)}
          title={`${opts.m ? `${opts.m.note} ` : ""}${on ? "Tap again to flip the order." : "Tap to sort."}`}
          className={"block w-full px-2.5 py-2 uppercase hover:text-ink " + (opts.left ? "text-left" : "text-right")}
        >
          {label}
          {on && <span aria-hidden>{pref.sort.desc ? " ▼" : " ▲"}</span>}
          {opts.m && <span className="block font-mono text-[9px] font-normal normal-case tracking-normal opacity-80">{GROUP_NAME.get(opts.m.group)}</span>}
        </button>
      </th>
    );
  };

  const total = inLayer.rows.length;
  const still = data?.partial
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
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
        <ProMetricPicker pref={pref} onChange={setPref} none={none} className={BTN_PRIMARY} />
        <button type="button" onClick={() => setPref(DEFAULT_PREF)} title="Back to the starting set of columns and sort" className={BTN_QUIET}>
          Reset
        </button>
        <button type="button" onClick={download} disabled={!data || exporting} className={BTN}>
          {exporting ? "Exporting…" : "Download Excel"}
        </button>
        {layer && onWholeIndustry && (
          <button type="button" onClick={onWholeIndustry} title={`Every listed covered company in ${name}`} className={BTN_QUIET}>
            Whole industry
          </button>
        )}
        {data && (
          <p className="text-xs text-ink-soft">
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
          </p>
        )}
      </div>
      {note && (
        <p role="status" className="text-xs text-danger">
          {note}
        </p>
      )}
      <ProChips pref={pref} onChange={setPref} />
      {still && (
        <p role="status" className="text-xs text-ink-soft">
          {still}
        </p>
      )}

      {/* Keyed by industry, so switching starts the box at the top left. */}
      <div key={slug} className="min-h-[260px] flex-1 basis-0 overflow-auto overscroll-contain rounded-xl border border-line bg-panel">
        {!data ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 p-6 text-center text-sm text-ink-soft">
            {fail === "missing" ? (
              "There is no Pro table for this page."
            ) : fail ? (
              <>
                <span>The table couldn’t load right now.</span>
                <button type="button" onClick={() => setReload((n) => n + 1)} className={BTN}>
                  Try again
                </button>
              </>
            ) : (
              `Loading ${name}’s covered companies…`
            )}
          </div>
        ) : total === 0 ? (
          <p className="p-6 text-center text-sm text-ink-soft">
            {layer ? "No listed covered companies in this layer. Whole industry shows the rest." : "No listed covered companies in this industry yet."}
          </p>
        ) : (
          <table className="min-w-full border-separate border-spacing-0 text-xs">
            <thead>
              <tr>
                {head("name", "Company", { left: true, sticky: true })}
                {columns.map((m) => head(m.id, `${m.pass ? "⏷ " : ""}${m.label}`, { m, left: m.format === "text" }))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.ticker} className="group">
                  <td className={TD + "sticky left-0 z-[1] min-w-[210px] max-w-[230px] border-r border-r-line bg-panel text-left"}>
                    <StockLink ticker={r.ticker} title={r.name} className="block truncate font-semibold text-accent hover:underline">
                      {r.name}
                    </StockLink>
                    <span className="block truncate font-mono text-[10px] text-ink-soft" title={`${r.ticker} · ${r.layer}`}>
                      {r.ticker}
                      {r.layer && ` · ${r.layer}`}
                    </span>
                  </td>
                  {columns.map((m) => {
                    const v = r.values[m.id] ?? null;
                    const c = formatCell(m, v);
                    // A figure from a latest year the site flags (a one-off, a merger, a business mix): shown, marked ⚠, with the note.
                    const flag = v != null ? r.flag?.[m.id] : undefined;
                    return (
                      <td
                        key={m.id}
                        title={v == null ? r.why[m.id] ?? "No figure" : flag ? `Note: ${flag}` : undefined}
                        className={TD + (m.format === "text" ? "text-left font-sans " : "text-right font-mono ") + (c.tone ? TONE[c.tone] : "")}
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
                  <td colSpan={columns.length + 1} className="px-2.5 py-3 text-left text-ink-soft">
                    No covered company passes every filter ({filters.map((m) => `⏷ ${m.label}`).join(" + ")}). Hide a ⏷ chip to see more.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex flex-wrap justify-between gap-1.5 text-[11px] text-ink-soft">
        <span>
          {data
            ? `${asOfLine(data.asOf)}. Price and technical readings are on the last close.${hasProjection(columns) ? ` ${PROJECTION_DISCLAIMER}` : ""}`
            : " "}
        </span>
        <span>Scroll sideways for more columns · tap a name for its pop-up</span>
      </div>
    </div>
  );
}

