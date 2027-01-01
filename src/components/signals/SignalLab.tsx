"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { CHECKS, COSTS, MAX_ENTRY, MAX_EXIT, PRESETS, RANGES, conditionFor, editsRules, encodeStrategy, rebalanceOf, tidyStrategy, type Strategy } from "@/lib/signals/strategy";
import { BAND_CHOICES, REBALANCE_RULES, SCHEME_SHORT, WEIGHT_SCHEMES, type RebalanceRule, type WeightScheme } from "@/lib/baskets/strategy";
import { REBALANCE_BUTTON } from "@/components/baskets/labels";
import { describeStrategy } from "@/lib/signals/describe";
import type { Hindsight } from "@/lib/signals/hindsight";
import type { SavedSignal } from "@/lib/signals/saved";
import type { Scope, TargetChoices } from "@/lib/signals/targets";
import { MINI_SEG, Panel } from "@/components/baskets/Panel";
import { ConfirmDialog } from "@/components/baskets/ConfirmDialog";
import { fmtDay, signedPct } from "@/lib/format";
import { RuleSetEditor, StopsEditor } from "./RuleBuilder";
import { StarterCards } from "./StarterCards";
import { HindsightNote } from "./HindsightNote";
import { StockResults, Readings } from "./StockResults";
import { BasketResults } from "./BasketResults";
import { SavedPanel } from "./SavedPanel";
import { SignalReport } from "./SignalReport";
import { BTN, FIELD, ctlLabel, segBtn, type Answer } from "./ui";
import { track } from "@/lib/analytics";
import { formatMix, isMixTarget, mixOf, picksOf, whereOf } from "@/lib/mix/mix";
import { pickNotes, type MixPick } from "@/lib/mix/note";
import { AddPicks, MixBar } from "@/components/mix/AddPicks";

// The signal backtest (docs/SIGNALS.md): pick a stock or basket, start from an idea or build rules,
// and see how they would have traded. It runs by itself when it opens, when another stock or basket
// is picked and when an idea card or saved rules are opened. Any other change (a control or a rule)
// only marks the results out of date: they stay on screen, dimmed, until Run backtest (or Enter in a
// rule's field), so a half-made rule isn't sent. A basket also takes the basket page's weighting and
// rebalancing choices; left alone they are the basket's saved weighting, never rebalanced. Download
// PDF prints the report (SignalReport) for the result on screen. Saved rules (one set per stock or
// basket) open where they were left, and their email switch turns on the nightly alert. `locked`: it
// was opened for one stock or basket (its pop-up or page), so there is no Stock/Basket switch or
// picker; opening another stock or saved signal goes to that one's own Signals page. Hindsight rules
// (one stock only) searches its last year for the rules with the highest return, opens them and runs
// them; they stay labelled as found in hindsight, without email alerts, until a rule is edited.
// "+ Add" puts another industry, stock or basket beside the one picked: the mix (lib/mix) runs as one
// equal-weight basket, kept only in the page's link. Its picks show as chips; taken back to one, the
// stock and basket menus return. Rules are saved, and emailed, for a stock or a saved basket, so a mix
// offers "Save as a basket" in place of both.

type Where = { scope: Scope; target: string };

/** The strategy as it is sent, saved and compared for a stock or a basket (a stock has no basket settings). */
const rulesFor = (w: Where, s: Strategy) => tidyStrategy(w.scope === "stock" ? s : { ...s, found: undefined }, w.scope);
const sameRules = (a: Strategy, b: Strategy) => JSON.stringify(tidyStrategy(a)) === JSON.stringify(tidyStrategy(b));

const WEIGHT_HELP: Record<WeightScheme, string> = { equal: "Every stock's slot the same size", mcap: "Slots sized by market cap", custom: "The % you set for each stock on the basket's page" };
const RULE_HELP: Record<RebalanceRule, string> = {
  never: "No rebalancing: slots are set on the first day, then left to move",
  monthly: "Every slot back to its target on the first trading day of each month",
  quarterly: "Every slot back to its target on the first trading day of each quarter",
  drift: "Every slot back to its target once any slot drifts past the band",
};

// What the tester wrote into its own link on this visit: the link's query, and the stock or basket and
// rules it stands for. Coming Back to the page, Next hands it the answer it first opened with, so the link
// decides. (Looked up by useSearchParams: the browser's own address is still the page being left while a new one is first drawn.)
const written = new Map<string, { where: Where; strategy: Strategy }>();

/** Keeps the page's link on what is open, so Back, a refresh and a bookmark return to it. */
function writeLink(w: Where, s: Strategy) {
  // Only while this page is the one showing: another page's address must not get its stock and rules.
  if (window.location.pathname !== "/signals") return;
  const url = new URL(window.location.href);
  url.searchParams.delete(w.scope === "stock" ? "b" : "t");
  url.searchParams.set(w.scope === "stock" ? "t" : "b", w.target);
  url.searchParams.set("s", encodeStrategy(rulesFor(w, s)));
  written.set(url.searchParams.toString(), { where: w, strategy: s });
  window.history.replaceState(null, "", url);
}

/** Where the page keeps the tester's tools beside its heading. */
const TOOLS_ID = "signal-tools";
const never = () => () => {};
const today = () => new Date().toISOString().slice(0, 10);

export function SignalLab({ choices, initial, initialStrategy, initialSaved, notFound, locked = false, siteUrl }: { choices: TargetChoices; initial: Where; initialStrategy: Strategy; initialSaved: SavedSignal[]; /** The link named a stock or basket that isn't available here. */ notFound?: string | null; locked?: boolean; /** The site's public address, for the report's method link. */ siteUrl: string }) {
  const link = useSearchParams().toString();
  const [back] = useState(() => written.get(link));
  const [where, setWhere] = useState<Where>(back?.where ?? initial);
  const [strategy, setStrategy] = useState<Strategy>(back?.strategy ?? initialStrategy);
  // The last answer, with the strategy it was run on (what the report prints).
  const [ran, setRan] = useState<{ key: string; answer: Answer; strategy: Strategy } | null>(null);
  // What a mix's picks turned out to be, from its last answer (a refusal names them too).
  const [mixPicks, setMixPicks] = useState<{ target: string; picks: MixPick[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(notFound && !back ? `${isMixTarget(notFound) ? "That link's picks aren't" : `${notFound} isn't`} a covered stock or one of your baskets, so this opened instead.` : null);
  const top = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const rulesRef = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState<SavedSignal[]>(initialSaved);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<SavedSignal | null>(null);
  // The last hindsight search, and whether one is running.
  const [search, setSearch] = useState<{ target: string; found: Hindsight } | null>(null);
  const [searching, setSearching] = useState(false);
  const searchReq = useRef(0);
  const req = useRef(0);

  const keyOf = (w: Where, s: Strategy) => `${w.scope}|${w.target}|${JSON.stringify(rulesFor(w, s))}`;
  /** Runs the backtest; true once its answer is on screen. */
  const run = useCallback(async (w: Where, s: Strategy): Promise<boolean> => {
    const id = ++req.current;
    setBusy(true);
    setError(null);
    // Before the answer: a run that fails or is left half-way keeps its link too.
    writeLink(w, s);
    try {
      const res = await fetch("/api/signals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scope: w.scope, target: w.target, strategy: rulesFor(w, s) }) });
      const body = await res.json().catch(() => null);
      if (id !== req.current) return false;
      if (Array.isArray(body?.picks)) setMixPicks({ target: w.target, picks: body.picks as MixPick[] });
      if (!res.ok) {
        setError(body?.error ?? "The backtest couldn't run right now. Try again shortly.");
        return false;
      }
      setRan({ key: keyOf(w, s), answer: body as Answer, strategy: rulesFor(w, s) });
      return true;
    } catch {
      if (id === req.current) setError("The backtest couldn't run right now. Check your connection and try again.");
      return false;
    } finally {
      if (id === req.current) setBusy(false);
    }
  }, []);

  // The first run, and again whenever another stock or basket is opened.
  const outer = `${where.scope}|${where.target}`;
  const latest = useRef({ where, strategy });
  // Kept current before the run below reads it (effects run in order).
  useEffect(() => {
    latest.current = { where, strategy };
  });
  useEffect(() => {
    void run(latest.current.where, latest.current.strategy);
  }, [outer, run]);

  const answer = ran?.answer ?? null;
  // Not while a run is in flight: opening another stock or basket runs by itself, and the note would be wrong.
  const stale = !busy && !!ran && ran.key !== keyOf(where, strategy);
  const here = saved.find((s) => s.scope === where.scope && s.target === where.target) ?? null;
  const dirty = !here || !sameRules(here.strategy, strategy);
  const stockAnswer = answer?.kind === "stock" && answer.target === where.target ? answer : null;
  const basketAnswer = answer?.kind === "basket" && answer.target === where.target ? answer : null;
  const unavailable = useMemo(() => {
    const out: Record<string, string> = {};
    for (const x of stockAnswer?.readings ?? []) if (x.unavailable) out[x.id] = x.unavailable;
    return out;
  }, [stockAnswer]);
  const sentence = describeStrategy(strategy);
  // Hindsight rules on screen, and the search that found them when it ran on this visit.
  const found = where.scope === "stock" ? (strategy.found ?? null) : null;
  const foundBy = found && search?.target === where.target && sameRules({ ...search.found.strategy, range: strategy.range, cost: strategy.cost }, strategy) ? search.found : null;

  // The idea whose rules are on screen (range and costs aside), highlighted in the cards; none once edited.
  const kept = { range: strategy.range, cost: strategy.cost, weighting: strategy.weighting, rebalance: strategy.rebalance, band: strategy.band };
  const preset = PRESETS.find((p) => sameRules({ ...p.strategy, ...kept }, strategy))?.id ?? "";

  // A basket's weighting: the one picked here, else its saved one (an industry basket's is equal).
  // Custom is the basket's own %, so it is offered only for a basket saved with them.
  const savedWeighting: WeightScheme = where.scope === "basket" ? (choices.baskets.find((b) => b.target === where.target)?.weighting ?? "equal") : "equal";
  const weighting: WeightScheme = strategy.weighting && (strategy.weighting !== "custom" || savedWeighting === "custom") ? strategy.weighting : savedWeighting;
  const rebalance = rebalanceOf(strategy);

  /** Drops a hindsight search still running, so it can't replace what was done since. */
  const stopSearch = () => {
    searchReq.current++;
    setSearching(false);
  };
  // Leaving the page drops it too: its run would write this page's rules into the next one's address.
  useEffect(
    () => () => {
      searchReq.current++;
    },
    [],
  );
  const set = (patch: Partial<Strategy>) => {
    const edited = editsRules(strategy, patch);
    // An edit makes the last note (added, saved, emails on) out of date.
    setNote(edited && searching ? "The hindsight search was stopped because you changed the rules." : null);
    if (edited) stopSearch();
    // An edited rule is no longer the one the hindsight search found; another range or cost is.
    setStrategy((s) => ({ ...s, ...patch, ...(edited ? { found: undefined } : {}) }));
  };
  /** Opens a stock or basket: with its saved rules if it has some, else with the rules on screen. */
  const go = (w: Where, rules?: Strategy, keepWeighting = false) => {
    const mine = rules ?? saved.find((s) => s.scope === w.scope && s.target === w.target)?.strategy;
    const moved = w.scope !== where.scope || w.target !== where.target;
    // A search still running was for the stock being left, or for rules now being replaced.
    if (moved || mine) stopSearch();
    setWhere(w);
    if (mine) {
      setStrategy(mine);
      setNote(rules ? null : "Your saved rules for this one are loaded.");
      // The same stock or basket with other rules (its saved ones): nothing else would run them.
      if (!moved) void run(w, mine);
    } else {
      setNote(null);
      // A weighting picked for one basket isn't carried to the next: that one opens at its own.
      // Nor are rules found on one stock's past the next one's hindsight rules.
      // (A mix being added to or cut down is still the same test, so its weighting stays; Custom is one basket's own.)
      if (moved) setStrategy((s) => ({ ...s, weighting: keepWeighting && s.weighting !== "custom" ? s.weighting : undefined, found: undefined }));
    }
  };
  // The picks behind what is open, and whether they are a mix. Taking the last one off goes back to a first choice.
  const picks = picksOf(where);
  const mixed = where.scope === "basket" && isMixTarget(where.target);
  const firstBasket: Where = { scope: "basket", target: choices.baskets[0]?.target ?? choices.industries[0].target };
  const offered = (target: string) => [...choices.baskets, ...choices.industries].some((x) => x.target === target);
  const setPicks = (next: string[]) => {
    const w = whereOf(next) ?? firstBasket;
    // One left that the basket menu doesn't list (shared by someone else, or gone) stays a chip.
    go(w.scope === "stock" || isMixTarget(w.target) || offered(w.target) ? w : mixOf(next), undefined, true);
  };
  /** The stocks the last answer ran on or had to leave out: what the mix holds. */
  const mixTickers = mixed && basketAnswer ? [...basketAnswer.heat, ...basketAnswer.skipped].map((x) => x.ticker).concat(basketAnswer.missing) : [];
  const mixNames = useMemo(
    () => new Map([...choices.stocks.map((x): [string, string] => [`stock:${x.ticker}`, x.name]), ...choices.industries.map((x): [string, string] => [x.target, x.name]), ...choices.baskets.map((x): [string, string] => [`basket:${x.target}`, x.name])]),
    [choices],
  );
  const foundPicks = mixed && mixPicks?.target === where.target ? mixPicks.picks : [];
  const names = foundPicks.length ? new Map([...mixNames, ...foundPicks.map((p): [string, string] => [p.id, p.name])]) : mixNames;
  /** A link to another stock's or basket's Signals: locked to it with Back to this page, or the full page. */
  const elsewhere = (w: Where, rules: Strategy, lockHere: boolean) => {
    stopSearch();
    const q = new URLSearchParams({ [w.scope === "stock" ? "t" : "b"]: w.target, s: encodeStrategy(rules) });
    if (lockHere) q.set("from", window.location.pathname + window.location.search);
    router.push(`/signals?${q}`);
  };
  const applyPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    stopSearch();
    setNote(null);
    const next = { ...p.strategy, ...kept };
    setStrategy(next);
    void run(where, next);
  };
  /** Searches this stock's last year for the rules with the highest return, then opens and runs them. */
  const findHindsight = async () => {
    const w = where;
    const id = ++searchReq.current;
    setSearching(true);
    setError(null);
    setNote(null);
    try {
      const res = await fetch("/api/signals/hindsight", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ target: w.target }) });
      const body = await res.json().catch(() => null);
      if (id !== searchReq.current) return;
      if (!res.ok || !body) return setError(body?.error ?? "The search couldn't run right now. Try again shortly.");
      const found = body as Hindsight;
      track("hindsight_rules", { target: w.target });
      setSearch({ target: w.target, found });
      setStrategy(found.strategy);
      void run(w, found.strategy);
    } catch {
      if (id === searchReq.current) setError("The search couldn't run right now. Check your connection and try again.");
    } finally {
      if (id === searchReq.current) setSearching(false);
    }
  };
  const addReading = (id: string) => {
    if (strategy.entry.conds.length >= MAX_ENTRY) return;
    set({ entry: { ...strategy.entry, conds: [...strategy.entry.conds, conditionFor(id)] } });
    setNote("Added to the entry rules.");
    rulesRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const save = async (alerts: boolean) => {
    // What is saved is what is on screen now.
    stopSearch();
    setSaving(true);
    setError(null);
    try {
      // Results out of date: run first, so what is saved is what the results on screen describe.
      if (stale && !(await run(where, strategy))) return;
      const res = await fetch("/api/signals/saved", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scope: where.scope, target: where.target, strategy: rulesFor(where, strategy), alerts }) });
      const body = await res.json().catch(() => null);
      if (!res.ok) return setError(body?.error ?? "Couldn't save right now. Try again shortly.");
      const s = body.saved as SavedSignal;
      track("save_signal", { scope: where.scope, target: where.target, alerts: alerts ? "on" : "off" });
      setSaved((list) => [s, ...list.filter((x) => x.id !== s.id)]);
      const off = here?.alerts && !s.alerts ? " Emails for this stock are now off: hindsight rules have none." : "";
      setNote(alerts ? "Saved, and emails are on: you'll get one when these rules are met on a close." : `Saved. These rules open here next time.${off}`);
    } catch {
      setError("Couldn't save right now. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };
  const toggleAlerts = async (s: SavedSignal, on: boolean) => {
    setSaved((list) => list.map((x) => (x.id === s.id ? { ...x, alerts: on } : x)));
    const res = await fetch("/api/signals/saved", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: s.id, alerts: on }) }).catch(() => null);
    if (!res?.ok) {
      setSaved((list) => list.map((x) => (x.id === s.id ? { ...x, alerts: !on } : x)));
      setError("Couldn't change the email right now. Try again shortly.");
    } else setNote(on ? `Emails on for ${s.name}: you'll get one when its rules are met on a close.` : `Emails off for ${s.name}.`);
  };
  const remove = async () => {
    const s = deleting;
    if (!s) return;
    const res = await fetch(`/api/signals/saved?id=${encodeURIComponent(s.id)}`, { method: "DELETE" }).catch(() => null);
    setDeleting(null);
    if (res?.ok) setSaved((list) => list.filter((x) => x.id !== s.id));
    else setError("Couldn't delete right now. Try again shortly.");
  };

  // Download PDF: the report is for the result on screen, so out-of-date results are run first; the
  // print dialog opens once the fresh answer (and with it the report) is drawn.
  const [printedOn, setPrintedOn] = useState(today);
  const tools = useSyncExternalStore(never, () => document.getElementById(TOOLS_ID), () => null);
  const noEntry = !strategy.entry.conds.length;
  const runNow = () => {
    if (!busy && !noEntry) void run(where, strategy);
  };
  const download = async () => {
    const day = today();
    setPrintedOn(day);
    if ((stale || !answer) && !(await run(where, strategy))) return;
    const name = where.scope === "stock" ? where.target : ([...choices.baskets, ...choices.industries].find((x) => x.target === where.target)?.name ?? (mixed ? "mix" : "basket"));
    // Two frames on, the new answer and its report are on the page.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        // The browser offers the page's title as the PDF's file name.
        const title = document.title;
        document.title = `NextResearch strategy test - ${name} - ${day}`;
        window.addEventListener("afterprint", () => (document.title = title), { once: true });
        window.print();
      }),
    );
  };
  const fresh = !!answer && !stale && !busy;

  const r = stockAnswer?.result ?? null;
  const status = noEntry
    ? "Add an entry condition to run or save these rules."
    : stale
    ? "Settings changed. Run the backtest to update the results."
    : stockAnswer
    ? r!.pending
      ? `${r!.pending === "entry" ? "Entry rules" : "An exit"} met on the ${fmtDay(stockAnswer.lastDay, { short: true })} close: the rules would trade at the next close.`
      : r!.now.in
        ? `The rules hold ${stockAnswer.ticker} since ${fmtDay(r!.now.since!, { short: true })} (${signedPct(r!.now.ret, 1)}).`
        : `The rules are out of ${stockAnswer.ticker}${r!.now.since ? ` since ${fmtDay(r!.now.since, { short: true })}` : ""}.`
    : basketAnswer
      ? `The rules hold ${basketAnswer.result.stocks.filter((s) => s.in).length} of ${basketAnswer.result.stats.size} stocks in ${basketAnswer.name}${basketAnswer.result.stocks.some((s) => s.pending) ? `; a rule was met on the last close for ${basketAnswer.result.stocks.filter((s) => s.pending).map((s) => s.ticker).join(", ")}` : ""}.`
      : null;

  return (
    <div ref={top} className="flex scroll-mt-16 flex-col gap-3">
      {/* What is being tested comes first: the stock or basket, then range, check and costs. Under the
          idea cards it sat a screen down, so the page didn't say whose backtest it was. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-b border-line border-t-ink py-2">
        {locked ? (
          <div className="flex min-w-0 items-center gap-1.5">
            <span className={ctlLabel}>{where.scope === "stock" ? "Stock" : "Basket"}</span>
            <span className="truncate text-sm font-semibold text-ink">
              {where.scope === "stock" ? `${choices.stocks.find((x) => x.ticker === where.target)?.name ?? where.target} · ${where.target}` : ([...choices.baskets, ...choices.industries].find((x) => x.target === where.target)?.name ?? "Basket")}
            </span>
          </div>
        ) : (
          <>
        {mixed ? (
          <MixBar tool="test" lead={picks.length > 1 ? "Testing together" : "Testing"} picks={picks} names={names} known={mixTickers} onChange={setPicks} />
        ) : (
          <>
        <div className={MINI_SEG} role="group" aria-label="Backtest on">
          {(["stock", "basket"] as const).map((sc) => (
            <button
              key={sc}
              type="button"
              aria-pressed={where.scope === sc}
              onClick={() => sc !== where.scope && go(sc === "stock" ? { scope: "stock", target: choices.stocks.find((x) => x.ticker === "BEL")?.ticker ?? choices.stocks[0].ticker } : firstBasket)}
              className={segBtn() + " px-3"}
            >
              {sc === "stock" ? "Stock" : "Basket"}
            </button>
          ))}
        </div>
        <label className="flex min-w-0 items-center gap-1.5">
          <span className={ctlLabel}>{where.scope === "stock" ? "Stock" : "Basket"}</span>
          {where.scope === "stock" ? (
            <select value={where.target} onChange={(e) => go({ scope: "stock", target: e.target.value })} className={FIELD + " min-w-0 max-w-[16rem]"}>
              {choices.stocks.map((s) => (
                <option key={s.ticker} value={s.ticker}>
                  {s.name} · {s.ticker}
                </option>
              ))}
            </select>
          ) : (
            <select value={where.target} onChange={(e) => go({ scope: "basket", target: e.target.value })} className={FIELD + " min-w-0 max-w-[18rem]"}>
              {choices.baskets.length > 0 && (
                <optgroup label="Your baskets">
                  {choices.baskets.map((b) => (
                    <option key={b.target} value={b.target}>
                      {b.name} · {b.size}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Industries">
                {choices.industries.map((b) => (
                  <option key={b.target} value={b.target}>
                    {b.name} · {b.size}
                  </option>
                ))}
              </optgroup>
            </select>
          )}
        </label>
        <AddPicks tool="test" current={picks} onAdd={(id) => setPicks([...picks, id])} label="+ Add" className={BTN + " font-semibold"} />
          </>
        )}
          </>
        )}
        {where.scope === "basket" && (
          <>
            <div className="flex items-center gap-1.5">
              <span className={ctlLabel}>Weighting</span>
              <div className={MINI_SEG} role="group" aria-label="Weighting">
                {WEIGHT_SCHEMES.filter((w) => w !== "custom" || savedWeighting === "custom").map((w) => (
                  <button key={w} type="button" aria-pressed={weighting === w} title={WEIGHT_HELP[w]} onClick={() => set({ weighting: w === savedWeighting ? undefined : w })} className={segBtn()}>
                    {SCHEME_SHORT[w]}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={ctlLabel}>Rebalancing</span>
              <div className={MINI_SEG} role="group" aria-label="Rebalancing">
                {REBALANCE_RULES.map((x) => (
                  <button key={x} type="button" aria-pressed={rebalance.rule === x} title={RULE_HELP[x]} onClick={() => set({ rebalance: x === "never" ? undefined : x, band: x === "drift" ? rebalance.band : undefined })} className={segBtn()}>
                    {REBALANCE_BUTTON[x]}
                  </button>
                ))}
              </div>
              {rebalance.rule === "drift" && (
                <label className="flex items-center gap-1">
                  <span className={ctlLabel}>Band</span>
                  <select value={rebalance.band} onChange={(e) => set({ band: Number(e.target.value) })} className={FIELD}>
                    {[...new Set([...BAND_CHOICES, rebalance.band])]
                      .sort((a, b) => a - b)
                      .map((c) => (
                        <option key={c} value={c}>
                          {c} pts
                        </option>
                      ))}
                  </select>
                </label>
              )}
            </div>
          </>
        )}
        <div className="flex items-center gap-1.5">
          <span className={ctlLabel}>Range</span>
          <div className={MINI_SEG} role="group" aria-label="Range">
            {RANGES.map((x) => (
              <button key={x} type="button" aria-pressed={strategy.range === x} onClick={() => set({ range: x })} className={segBtn()}>
                {x}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={ctlLabel}>Check rules</span>
          <div className={MINI_SEG} role="group" aria-label="Check rules">
            {CHECKS.map((x) => (
              <button key={x.id} type="button" aria-pressed={strategy.check === x.id} onClick={() => set({ check: x.id })} className={segBtn()}>
                {x.label}
              </button>
            ))}
          </div>
        </div>
        <label className="flex items-center gap-1.5">
          <span className={ctlLabel}>Costs</span>
          <select value={strategy.cost} onChange={(e) => set({ cost: Number(e.target.value) })} className={FIELD}>
            {(COSTS.includes(strategy.cost) ? COSTS : [...COSTS, strategy.cost].sort((a, b) => a - b)).map((c) => (
              <option key={c} value={c}>
                {c === 0 ? "None" : `${c}% round trip`}
              </option>
            ))}
          </select>
        </label>
        <StarterCards active={preset} hindsight={!!found} onPick={applyPreset} />
        {where.scope === "stock" && (
          <button type="button" onClick={() => void findHindsight()} disabled={searching} title="Searches this stock's last year for the rules with the highest return: a look back, not a forecast" className={BTN}>
            {searching ? "Searching the last year…" : "Hindsight rules · last 1 year"}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-y border-line py-2 text-[13px]/[18px]">
          <span role="status" className={"font-semibold " + (stale && !noEntry ? "text-amber-ink" : "text-ink")}>
            {status ?? (busy ? "Running the backtest…" : "")}
          </span>
          {note && <span className="text-ink-soft">{note}</span>}
          <span className="ml-auto flex flex-wrap items-center gap-2">
            <button type="button" onClick={runNow} disabled={busy || noEntry} className={BTN + " btn-solid"}>
              {busy ? "Running…" : "Run backtest"}
            </button>
{mixed ? (
              mixTickers.length > 0 && (
                <Link href={`/baskets/new?from=${encodeURIComponent(`pick:${mixTickers.join(",")}`)}&src=${encodeURIComponent(`test:${formatMix(picks)}`)}&rules=${encodeStrategy(rulesFor(where, strategy))}`} title="Rules are saved for a stock or a basket. Save this mix as a basket, and you come back here on it with these rules, to save them and get emails." className={BTN + " font-semibold"}>
                  Save as a basket to get emails
                </Link>
              )
            ) : (
              <>
            <button type="button" disabled={saving || noEntry || (!dirty && !!here)} onClick={() => void save(!found && (here?.alerts ?? false))} className={BTN}>
              {!here ? "Save these rules" : dirty ? "Update saved rules" : "Saved"}
            </button>
            {found && !here?.alerts ? null : !here?.alerts ? (
              <button type="button" disabled={saving || noEntry} onClick={() => void (here && !dirty ? toggleAlerts(here, true) : save(true))} className={BTN + " font-semibold"}>
                {here && !dirty ? "Email alerts" : "Save + email alerts"}
              </button>
            ) : (
              <button type="button" onClick={() => void toggleAlerts(here, false)} className={BTN}>
                Emails on · turn off
              </button>
            )}
              </>
            )}
          </span>
      </div>
      {pickNotes(foundPicks).map((n) => (
        <p key={n} role="status" className="text-[13px]/[18px] text-ink-soft">
          {n}
        </p>
      ))}
      {error && (
        <p role="alert" className="py-1 text-[13px]/[18px] text-danger">
          {error}
        </p>
      )}
      {found && <HindsightNote found={found} search={foundBy} />}
      {stockAnswer && (stockAnswer.gaps.hl || stockAnswer.gaps.vol) && (
        <p className="py-1 text-[13px] text-ink-soft">
          {stockAnswer.name}&rsquo;s stored prices have {stockAnswer.gaps.hl && stockAnswer.gaps.vol ? "closes only" : stockAnswer.gaps.hl ? "closes and volumes but no daily high or low" : "no volume"}, so indicators that need{" "}
          {stockAnswer.gaps.hl && stockAnswer.gaps.vol ? "the rest" : stockAnswer.gaps.hl ? "the high and low" : "volume"} are marked n/a.
        </p>
      )}

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0">
          {stockAnswer ? (
            <StockResults answer={stockAnswer} strategy={ran?.strategy ?? strategy} busy={busy} stale={stale} />
          ) : basketAnswer ? (
            <BasketResults
              answer={basketAnswer}
              busy={busy}
              stale={stale}
              onOpenStock={(t) => {
                // From a mix too: its own page, with Back to the mix, which nothing else keeps.
                if (locked || mixed) return elsewhere({ scope: "stock", target: t }, strategy, true);
                go({ scope: "stock", target: t }, strategy);
                top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
              }}
            />
          ) : (
            <div className={"flex min-h-64 items-center justify-center border-t border-ink border-b border-b-line text-sm text-ink-soft " + (busy ? "animate-pulse" : "")}>
              {busy ? (where.scope === "basket" ? "Running the rules on every stock in the basket…" : "Running the backtest…") : "No result yet."}
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <Panel
            title="Rules"
            info={
              <>
                A rule met on a close trades at the next close; exit controls are checked on every close. On weekly or monthly checks, a cross is counted from the
                previous week&apos;s or month&apos;s last close. The picker shows what each indicator measures.{" "}
                <Link href="/signals/indicators" className="font-semibold text-accent underline">
                  Indicators guide
                </Link>
              </>
            }
            bodyClassName="flex flex-col gap-3 p-2.5"
          >
            {/* Enter in a rule's number field runs the backtest (menus and the indicator search keep Enter for themselves). */}
            <div
              className="contents"
              onKeyDown={(e) => {
                if (e.key !== "Enter" || !(e.target instanceof HTMLInputElement) || e.target.type !== "number") return;
                e.preventDefault();
                runNow();
              }}
            >
            <div ref={rulesRef} className="scroll-mt-20 bg-panel px-3 py-2 text-[13px]/[18px] leading-relaxed text-ink">
              {strategy.entry.conds.length ? (
                <>
                  <p>{sentence.entry}</p>
                  <p className="mt-0.5">{sentence.exit}</p>
                </>
              ) : (
                <p className="text-amber-ink">Add an entry condition: the rules need at least one to get in.</p>
              )}
            </div>
            <RuleSetEditor title="Entry when" note="are true" rules={strategy.entry} max={MAX_ENTRY} unavailable={unavailable} onChange={(entry) => set({ entry })} />
            <RuleSetEditor title="Exit when" note="are true" rules={strategy.exit} max={MAX_EXIT} unavailable={unavailable} onChange={(exit) => set({ exit })} />
            <StopsEditor stops={strategy.stops} onChange={(stops) => set({ stops })} atrUnavailable={unavailable.atrPct ?? null} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={runNow} disabled={busy || noEntry} className={BTN}>
                {busy ? "Running…" : "Run backtest"}
              </button>
              <span className="text-[13px] text-ink-soft">or press Enter in a rule&rsquo;s field</span>
            </div>
          </Panel>

          <SavedPanel saved={saved} current={here?.id ?? null} onOpen={(s) => (locked ? s.scope !== where.scope || s.target !== where.target ? elsewhere({ scope: s.scope, target: s.target }, s.strategy, false) : go(where, s.strategy) : mixed ? elsewhere({ scope: s.scope, target: s.target }, s.strategy, false) : go({ scope: s.scope, target: s.target }, s.strategy))} onAlerts={toggleAlerts} onDelete={setDeleting} />

          {stockAnswer && (
            <Panel title={`Readings now · ${stockAnswer.ticker} · ${fmtDay(stockAnswer.lastDay, { short: true })} close`} info={
                <>
                  Each indicator on the last close; + adds it to the entry rules. Trend percentile here is the one every page shows; a backtest ranks each past day from stored prices, which can differ by a point or two.{" "}
                  <Link href="/signals/indicators" className="font-semibold text-accent underline">
                    Indicators guide
                  </Link>
                </>
              } bodyClassName="overflow-x-auto">
              <Readings answer={stockAnswer} onAdd={addReading} full={strategy.entry.conds.length >= MAX_ENTRY} />
            </Panel>
          )}
        </div>
      </div>

      <p className="text-[13px] leading-relaxed text-ink-soft">
        Past prices only: no taxes, dividends not added, costs as set above. Rules describe what prices did; they are not buy or sell calls. A research tool, not investment advice.
      </p>

      {tools &&
        createPortal(
          <button type="button" onClick={() => void download()} disabled={busy || noEntry} title="Opens the print dialog with a short report of this result: choose Save as PDF there" className={BTN}>
            Download PDF
          </button>,
          tools,
        )}
      {ran && fresh && <SignalReport answer={ran.answer} strategy={ran.strategy} printedOn={printedOn} siteUrl={siteUrl} search={foundBy} />}

      <ConfirmDialog open={!!deleting} title="Delete saved strategy?" confirmLabel="Delete" danger onConfirm={() => void remove()} onCancel={() => setDeleting(null)}>
        The saved rules for {deleting?.name} and their email alert are removed. This can&rsquo;t be undone.
      </ConfirmDialog>
    </div>
  );
}
