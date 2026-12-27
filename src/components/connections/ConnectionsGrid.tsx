"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { InfoTip } from "@/components/InfoTip";
import { ConnectionsSearch } from "@/components/ConnectionsSearch";
import { StockLink } from "@/components/stock/StockLink";
import { connectionRowId, type ConnectionsSearchEntry } from "@/lib/connections-search";
import {
  CONNECTIONS_FIRST,
  gridRows,
  searchEntries,
  selectRows,
  shareSentence,
  shareWord,
  squareText,
  stepHref,
  type GridData,
  type GridRow,
  type GridSort,
  type ShareLevel,
} from "@/lib/connections-grid";

// The grid needs about 1100px: under that each company is a list row with a strip of its squares.
// The server sends both; once the page runs, only the one that fits is drawn.
const WIDE = "(min-width: 1101px)";
const subscribeWide = (onChange: () => void) => {
  const m = window.matchMedia(WIDE);
  m.addEventListener("change", onChange);
  return () => m.removeEventListener("change", onChange);
};
const useWide = (): boolean | null =>
  useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE).matches,
    () => null,
  );

const SORTS: { id: GridSort; label: string }[] = [
  { id: "chains", label: "Most chains" },
  { id: "score", label: "Highest exposure score" },
];
const SHARES: { min: ShareLevel; label: string }[] = [
  { min: 1, label: "Any share" },
  { min: 2, label: "Medium or high" },
  { min: 3, label: "High only" },
];

// Size and weight of ink carry the share, so a square reads the same in light and dark and is never
// mistaken for a gain or a loss.
const SQUARE: Record<ShareLevel, string> = { 1: "h-2 w-2 bg-ink/50", 2: "h-3.5 w-3.5 bg-ink/70", 3: "h-5 w-5 bg-ink" };
const Square = ({ lv, className = "inline-block" }: { lv: ShareLevel; className?: string }) => <span aria-hidden className={`flex-none ${SQUARE[lv]} ${className}`} />;

const Caret = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 10 6" width="10" height="6" aria-hidden className={"flex-none fill-current " + (open ? "rotate-180" : "")}>
    <path d="M0 0h10L5 6z" />
  </svg>
);

const stepsId = (ticker: string) => `${connectionRowId(ticker)}-steps`;

// A company's steps under High, Medium and Low, each linking to that step of its industry.
function Steps({ row, data }: { row: GridRow; data: GridData }) {
  const groups = ([3, 2, 1] as const).map((lv) => ({ lv, steps: row.steps.filter((s) => s.lv === lv) })).filter((g) => g.steps.length > 0);
  return (
    <div id={stepsId(row.ticker)} className="px-1 pb-3 pt-1 min-[1101px]:px-[18px] min-[1101px]:pt-3.5">
      <div className="grid gap-x-10 gap-y-3.5 pb-1.5 pt-1.5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr))]">
        {groups.map((g) => (
          <div key={g.lv} className="flex flex-col gap-1">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <Square lv={g.lv} />
              {shareWord(g.lv)} share of the business
            </p>
            <ul className="flex flex-col">
              {g.steps.map((s, k) => (
                <li key={k} className="text-[15px] leading-[1.45]">
                  {/* The whole entry is the link, so a thumb has two lines to land on. */}
                  <Link href={stepHref(data.industries[s.i], s)} prefetch={false} className="group/step block py-1">
                    <span className="font-semibold text-ink underline underline-offset-2 group-hover/step:text-accent">{data.industries[s.i].name}</span>
                    <span className="block text-ink-soft">
                      {s.label}
                      {s.role >= 0 ? ` · ${data.roles[s.role]}` : ""}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="flex flex-wrap items-center gap-x-6 text-[15px]">
        <StockLink ticker={row.ticker} className="inline-flex min-h-10 items-center font-semibold text-ink underline underline-offset-2 hover:text-accent">
          Open {row.name}
        </StockLink>
        <span className="text-ink-soft">
          Exposure score <span className="num">{row.score}</span>: steps weighted by how much of the business they are
        </span>
      </p>
    </div>
  );
}

type RowProps = {
  row: GridRow;
  data: GridData;
  open: boolean;
  withId: boolean;
  onToggle: (ticker: string) => void;
  /** The picked industry's column. */
  picked: number | null;
  /** The figure beside the name is the one the rows are ordered by. */
  sort: GridSort;
};

const WideRow = memo(function WideRow({ row, data, open, withId, onToggle, picked, sort }: RowProps) {
  return (
    <>
      <tr id={withId ? connectionRowId(row.ticker) : undefined} data-conn={row.ticker} className={"group " + (open ? "bg-panel" : "bg-bg hover:bg-panel")}>
        <th scope="row" className="sticky left-0 z-[1] border-b border-line bg-inherit p-0 text-left font-normal">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={open ? stepsId(row.ticker) : undefined}
            onClick={() => onToggle(row.ticker)}
            className="flex min-h-12 w-full flex-col justify-center py-1.5 pr-3 text-left leading-tight"
          >
            <span className="block max-w-full truncate font-semibold text-ink group-hover:text-accent" title={row.name}>
              {row.name}
            </span>
            <span className="flex items-center gap-1.5 text-[13px] text-ink-soft">
              {row.ticker}
              <Caret open={open} />
            </span>
          </button>
        </th>
        <td className="num border-b border-line py-0 pl-2 pr-0 align-middle text-ink">{sort === "score" ? row.score : row.chains}</td>
        {row.cells.map((lv, i) => {
          const text = lv ? squareText(row, i, data) : undefined;
          return (
            <td key={i} title={text} className={"border-b border-line p-0 align-middle " + (picked === i ? "bg-gold/20" : "")}>
              {lv ? (
                <>
                  <Square lv={lv} className="mx-auto block" />
                  <span className="sr-only">{text}</span>
                </>
              ) : null}
            </td>
          );
        })}
      </tr>
      {open && (
        <tr>
          <td colSpan={row.cells.length + 2} className="border-b border-ink bg-panel p-0">
            {/* Held to the visible width, so the steps stay put if the grid is scrolled sideways. */}
            <div className="sticky left-0 w-[min(100%,calc(100vw-2.5rem))]">
              <Steps row={row} data={data} />
            </div>
          </td>
        </tr>
      )}
    </>
  );
});

const NarrowRow = memo(function NarrowRow({ row, data, open, withId, onToggle, picked, sort }: RowProps) {
  const strip = row.cells.filter((lv): lv is ShareLevel => lv > 0).sort((a, b) => b - a);
  // The strip has no columns, so with an industry picked the row says its share there in words.
  const here = picked == null ? 0 : row.cells[picked];
  return (
    <li id={withId ? connectionRowId(row.ticker) : undefined} data-conn={row.ticker} className={"scroll-mt-24 border-b border-line " + (open ? "bg-panel" : "")}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? stepsId(row.ticker) : undefined}
        onClick={() => onToggle(row.ticker)}
        className="flex w-full flex-col gap-2 px-1 py-3 text-left"
      >
        <span className="flex items-baseline justify-between gap-3">
          <span className="font-semibold leading-snug text-ink">{row.name}</span>
          <span className="num flex flex-none items-center gap-1.5 whitespace-nowrap text-sm text-ink-soft">
            {sort === "score" ? `Score ${row.score}` : `${row.chains} chains`}
            <Caret open={open} />
          </span>
        </span>
        <span className="flex min-h-5 flex-wrap items-center gap-x-3 gap-y-1">
          <span aria-hidden className="flex flex-wrap items-center gap-[5px]">
            {strip.map((lv, k) => (
              <Square key={k} lv={lv} />
            ))}
          </span>
          {here ? <span className="text-sm text-ink-soft">{shareWord(here)} share here</span> : null}
        </span>
      </button>
      {/* What the strip shows, in words. */}
      <p className="sr-only">{shareSentence(row, data)}</p>
      {open && <Steps row={row} data={data} />}
    </li>
  );
});

export function ConnectionsGrid({ data, children }: { data: GridData; /** The page's heading and intro, set beside the search box. */ children: ReactNode }) {
  const wide = useWide();
  const rows = useMemo(() => gridRows(data), [data]);
  const index = useMemo(() => searchEntries(data), [data]);

  const [sort, setSort] = useState<GridSort>("chains");
  const [min, setMin] = useState<ShareLevel>(1);
  const [industry, setIndustry] = useState<number | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  // A company picked in the search box: drawn even when it sits past the first screen, then scrolled to.
  const [found, setFound] = useState<{ ticker: string; n: number } | null>(null);
  // An industry picked in the search box: the note about it takes the focus.
  const [toNote, setToNote] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLParagraphElement>(null);

  const selected = useMemo(() => selectRows(rows, { sort, min, industry }), [rows, sort, min, industry]);
  // An industry's companies are all drawn (a column holds a few dozen at most); otherwise the first screen.
  const capped = industry == null && !all && selected.length > CONNECTIONS_FIRST;
  const shown = capped ? selected.filter((r, i) => i < CONNECTIONS_FIRST || r.ticker === found?.ticker) : selected;
  const rest = capped ? selected.filter((r, i) => i >= CONNECTIONS_FIRST && r.ticker !== found?.ticker) : [];

  const toggle = useCallback((ticker: string) => setOpen((o) => (o === ticker ? null : ticker)), []);
  const pickIndustry = (i: number | null) => {
    setIndustry(i);
    setFound(null);
  };

  const onSearchPick = (entry: ConnectionsSearchEntry) => {
    if (entry.kind === "sector") {
      const i = data.industries.findIndex((x) => `s:${x.slug}` === entry.key);
      if (i < 0) return;
      pickIndustry(i);
      setToNote((n) => n + 1);
      return;
    }
    const row = rows.find((r) => r.ticker === entry.ticker);
    if (!row) return;
    // Filters that would hide it are dropped.
    if (selectRows([row], { sort, min, industry }).length === 0) {
      setMin(1);
      setIndustry(null);
    }
    setOpen(row.ticker);
    setFound((f) => ({ ticker: row.ticker, n: (f?.n ?? 0) + 1 }));
  };

  // After the found company's row is drawn: bring it to the middle of the screen, move the focus to
  // it (which also drops the phone keyboard) and let it glow briefly.
  useEffect(() => {
    if (!found) return;
    const row = [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-conn]") ?? [])].find((el) => el.dataset.conn === found.ticker && el.offsetParent !== null);
    if (!row) return;
    row.scrollIntoView({ block: "center" });
    const button = row.querySelector<HTMLElement>("button");
    button?.focus({ preventScroll: true });
    // A table row takes no outline of its own in every browser, so there the company's cell glows.
    const glow = row.tagName === "TR" ? (button ?? row) : row;
    glow.classList.remove("nr-row-flash");
    void glow.offsetWidth; // restart the animation on a repeat pick
    glow.classList.add("nr-row-flash");
    const t = window.setTimeout(() => glow.classList.remove("nr-row-flash"), 1800);
    return () => window.clearTimeout(t);
  }, [found]);

  useEffect(() => {
    if (toNote) noteRef.current?.focus();
  }, [toNote]);

  // A link to one company ("/connections#conn-KAYNES", from the stock pop-up) opens that company's row, wherever
  // it is in the list; also when the address changes while the page is open.
  useEffect(() => {
    const openFromAddress = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const row = id ? rows.find((r) => connectionRowId(r.ticker) === id) : undefined;
      if (!row) return;
      setMin(1);
      setIndustry(null);
      setOpen(row.ticker);
      setFound((f) => ({ ticker: row.ticker, n: (f?.n ?? 0) + 1 }));
    };
    openFromAddress();
    window.addEventListener("hashchange", openFromAddress);
    return () => window.removeEventListener("hashchange", openFromAddress);
  }, [rows]);

  // The grid's column names stay in view while the page scrolls: held just under the site header, whose
  // height is measured. Only while the grid fits its box, because a box that scrolls sideways can't hold them.
  const [gridBox, setGridBox] = useState<HTMLDivElement | null>(null);
  const [headTop, setHeadTop] = useState<number | null>(null);
  useEffect(() => {
    if (!gridBox) return;
    const header = document.querySelector("header");
    const measure = () => {
      const table = gridBox.querySelector("table");
      const cs = getComputedStyle(gridBox);
      const room = gridBox.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const min = table ? parseFloat(getComputedStyle(table).minWidth) || 0 : 0;
      setHeadTop(table && min <= room + 1 ? Math.round(header?.getBoundingClientRect().height ?? 0) : null);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(gridBox);
    if (header) ro.observe(header);
    return () => ro.disconnect();
  }, [gridBox]);
  const held = headTop != null;
  const headStyle = held ? { top: headTop } : undefined;

  const picked = industry == null ? null : data.industries[industry];
  const shareHere = min === 3 ? " at a high share" : min === 2 ? " at a medium or high share" : "";
  const rowProps = (row: GridRow, withId: boolean) => ({ row, data, open: open === row.ticker, withId, onToggle: toggle, picked: industry, sort });

  return (
    <div ref={rootRef} className="flex flex-col gap-[26px]">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
        {children}
        <div className="w-full sm:max-w-md lg:w-80 lg:flex-none xl:w-96">
          <ConnectionsSearch index={index} onPick={onSearchPick} />
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-1 border-b border-line">
        <div className="flex flex-wrap gap-x-9">
          <div role="group" aria-label="Order" className="flex flex-wrap items-center gap-x-3 sm:gap-x-5">
            <span className="text-sm text-ink-soft">Order</span>
            {SORTS.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={sort === s.id}
                onClick={() => {
                  setSort(s.id);
                  setFound(null);
                }}
                className="tab -mb-px"
              >
                {s.label}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Show" className="flex flex-wrap items-center gap-x-3 sm:gap-x-5">
            <span className="text-sm text-ink-soft">Show</span>
            {SHARES.map((s) => (
              <button
                key={s.min}
                type="button"
                aria-pressed={min === s.min}
                onClick={() => {
                  setMin(s.min);
                  setFound(null);
                }}
                className="tab -mb-px"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-[18px] gap-y-1.5 pb-3 pt-1 text-sm text-ink-soft">
          <span className="inline-flex items-center gap-[7px]">
            <Square lv={1} />
            {shareWord(1)}
          </span>
          <span className="inline-flex items-center gap-[7px]">
            <Square lv={2} />
            {shareWord(2)}
          </span>
          <span className="inline-flex flex-none items-center gap-[7px]">
            <Square lv={3} />
            <span className="whitespace-nowrap">{shareWord(3)} share of the business</span>
            <span className="ml-1 inline-flex">
              <InfoTip label="What share of the business means">
                Each step a company sits at carries an exposure strength: High, Medium or Low. It is how much of the company&apos;s business rides on that step. A square shows its strongest step in that industry.
                The strength is an editorial classification in three bands, not a reported figure.
              </InfoTip>
            </span>
          </span>
        </div>
      </div>

      <p role="status" className="sr-only">
        {picked ? `${picked.name}: ` : ""}
        {selected.length} {selected.length === 1 ? "company" : "companies"}
        {capped ? `, the first ${shown.length} shown` : ""}
      </p>

      {picked && (
        <p ref={noteRef} tabIndex={-1} className="flex scroll-mt-24 flex-wrap items-center gap-x-[18px] gap-y-2 bg-panel px-4 py-3 text-ink">
          <span>
            <strong className="font-semibold">{picked.name}</strong>: <span className="num">{selected.length}</span> connected {selected.length === 1 ? "company earns" : "companies earn"} here{shareHere}.
          </span>
          <button type="button" onClick={() => pickIndustry(null)} className="btn bg-bg font-semibold">
            Show all industries
          </button>
          <Link href={`/sector/${picked.slug}`} className="inline-flex min-h-10 items-center font-semibold text-ink underline underline-offset-2 hover:text-accent">
            Open the industry
          </Link>
        </p>
      )}

      {shown.length === 0 ? (
        <p className="flex flex-wrap items-center gap-x-[18px] gap-y-2 border-y border-line py-5 text-ink-soft">
          No connected company has that share{picked ? " here" : ""}.
          <button type="button" onClick={() => setMin(1)} className="btn font-semibold">
            Show any share
          </button>
        </p>
      ) : (
        <>
          {wide !== false && (
            // The margin leaves room inside the box for a focus ring and a found row's glow. It scrolls
            // sideways only when the grid is wider than the page.
            <div ref={setGridBox} className={"-m-1 hidden p-1 min-[1101px]:block " + (held ? "" : "overflow-x-auto")}>
              <table className="w-full table-fixed border-separate border-spacing-0 border-t border-ink text-left text-[15px]" style={{ minWidth: `${19.5 + data.industries.length * 1.5}rem` }}>
                <caption className="sr-only">Connected companies and the industries they earn in. A square marks an industry and its size the share of the business there.</caption>
                <colgroup>
                  <col className="w-[15.5rem]" />
                  <col className="w-16" />
                  {data.industries.map((x) => (
                    <col key={x.slug} />
                  ))}
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col" style={headStyle} className={"sticky left-0 border-b border-ink bg-bg pb-2 pr-3 " + (held ? "z-[3]" : "z-[1]") + " align-bottom text-[13px] font-semibold text-ink-soft"}>
                      Company
                      <span className="block font-normal">Pick one to see its steps</span>
                    </th>
                    <th scope="col" style={headStyle} className={"border-b border-ink bg-bg pb-2 pl-2 align-bottom text-[13px] font-semibold text-ink-soft " + (held ? "sticky z-[2]" : "")}>
                      {sort === "score" ? "Score" : "Chains"}
                    </th>
                    {data.industries.map((x, i) => (
                      <th key={x.slug} scope="col" style={headStyle} className={"border-b border-ink p-0 align-bottom " + (held ? "sticky z-[2] " : "") + (industry === i ? "bg-[color-mix(in_srgb,var(--gold)_20%,var(--bg))]" : "bg-bg")}>
                        <button
                          type="button"
                          aria-pressed={industry === i}
                          title={industry === i ? "Show all industries" : `Show companies in ${x.name}`}
                          onClick={() => pickIndustry(industry === i ? null : i)}
                          className="flex h-[13.5rem] w-full items-end justify-center pb-2.5 pt-2 text-ink hover:bg-panel hover:text-accent"
                        >
                          <span className={"max-h-full rotate-180 overflow-hidden text-ellipsis whitespace-nowrap text-[13px] [writing-mode:vertical-rl] " + (industry === i ? "font-bold" : "font-medium")}>{x.short}</span>
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((row) => (
                    <WideRow key={row.ticker} {...rowProps(row, wide === true)} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {wide !== true && (
            <ul className="border-t border-ink text-[15px] min-[1101px]:hidden">
              {shown.map((row) => (
                <NarrowRow key={row.ticker} {...rowProps(row, true)} />
              ))}
            </ul>
          )}
        </>
      )}

      {/* The companies past the first screen, as plain text until "Show all" draws their rows, so the
          page's HTML names every connected company and its industries. */}
      {rest.length > 0 && (
        <ul hidden>
          {rest.map((r) => (
            <li key={r.ticker}>
              {r.name} ({r.ticker}): {shareSentence(r, data)}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-x-7 gap-y-2.5">
        {industry == null && selected.length > CONNECTIONS_FIRST && (
          <button
            type="button"
            onClick={() => {
              setAll((a) => !a);
              setFound(null);
            }}
            className="btn"
          >
            {all ? `Show the first ${CONNECTIONS_FIRST}` : `Show all ${selected.length} companies`}
          </button>
        )}
        <p className="max-w-[720px] text-[15px] text-ink-soft">The share of business is an editorial classification in three bands, not a reported figure. Information and research only, not investment advice.</p>
      </div>
    </div>
  );
}
