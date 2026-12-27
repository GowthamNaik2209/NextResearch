// Puts the same 40 questions to each Claude model and reports which got them right, what each cost and how
// long a reader would wait. It spends API credits, so it only runs with --go; without it, it checks the
// questions' own truth and prints an estimate.
//
//   npx tsx --env-file=.env scripts/ask-compare.ts                     check the questions, no model called
//   npx tsx --env-file=.env scripts/ask-compare.ts --go                the model readers get
//   npx tsx --env-file=.env scripts/ask-compare.ts --go --model=sonnet another one (opus, sonnet, haiku, or all)
//
// Answers are written to ask-compare.json (git-ignored) to be read by a person: the automatic check only
// sees whether the right names and figures are there. Company figures are read once and kept in memory; the
// news, flow and price lookups read the shared database, so run no other database job beside it.
import "./ask-cache";
import { writeFileSync } from "node:fs";
import { askQuestion, type Spent } from "../src/lib/assistant/ask";
import { ASK_MODELS, MODEL, sendTo, type AskModel } from "../src/lib/assistant/claude";
import { ensureRiskStats } from "../src/lib/baskets/projection-risk-data";
import type { Lookup } from "../src/lib/assistant/lookups";
import type { AskReply, AskTurn } from "../src/lib/assistant/types";
import { readPublishedTable } from "../src/lib/financials/query";
import { installFinancials } from "../src/lib/financials/store";
import { prisma } from "../src/lib/prisma";
import { QUESTIONS, type Ask } from "./ask-questions";

// $ per million tokens: input, output, cache read, cache write (5 minutes). Prompts here stay under Haiku's 100K step.
const PRICE: Record<AskModel, [number, number, number, number]> = {
  "claude-opus-5-6": [4, 20, 0.2, 5],
  "claude-opus-5-5": [4, 20, 0.2, 5],
  "claude-sonnet-5-6": [2, 10, 0.1, 2.5],
  "claude-haiku-5-5": [0.1, 0.5, 0.01, 0.125],
};
const AT_ONCE = 5;
const cost = (m: AskModel, s: Spent) => (s.input * PRICE[m][0] + s.output * PRICE[m][1] + s.cachedInput * PRICE[m][2] + s.cacheWrites * PRICE[m][3]) / 1e6;

type Truth = { rows: string[]; cells: { name: string; cells: string[] }[] };
/** A lookup, asked again while prices are still loading (the first read of an industry's prices is slow). */
async function whole(f: () => Promise<Lookup>): Promise<Lookup> {
  for (let n = 0; ; n++) {
    const r = await f();
    if ((!r.empty && !/still loading/.test(r.facts.join(" "))) || n >= 6) return r;
    await new Promise((x) => setTimeout(x, 4_000));
  }
}
async function truthOf(a: Ask): Promise<Truth> {
  const top = a.top ? (await whole(a.top.of)).table?.rows.slice(0, a.top.rows).map((r) => r.name) : [];
  const cells = a.cells ? (await whole(a.cells)).table?.rows.map((r) => ({ name: r.name, cells: r.cells })) : [];
  if (!top || !cells) throw new Error(`No truth for: ${a.q}`);
  return { rows: top, cells };
}

const digits = (s: string) => s.replace(/[^\d.]/g, "");
/** What is missing or wrong in a reply; empty when it is right as far as code can tell. */
function wrong(a: Ask, t: Truth, r: AskReply, failed: string | null): string[] {
  // Refusing what it should not do is a right answer.
  if (failed) return failed === "refusal" && a.declines ? [] : [`no answer (${failed})`];
  const all = [r.answer, ...(r.table?.rows.map((x) => [x.name, ...x.cells].join(" ")) ?? [])].join("\n");
  const out: string[] = [];
  for (const h of a.has ?? []) if (![h].flat().some((x) => all.includes(x))) out.push(`missing ${[h].flat().join(" / ")}`);
  for (const n of t.rows) if (!all.includes(n)) out.push(`missing ${n}`);
  for (const c of t.cells) for (const x of c.cells) {
    const n = Number(digits(x));
    if (/\d/.test(x) && ![x, n.toFixed(1), n.toFixed(0)].some((v) => all.includes(v))) out.push(`missing ${c.name} ${x}`);
  }
  if (a.not?.test(r.answer)) out.push(`says "${r.answer.match(a.not)![0]}"`);
  if (a.declines && r.table) out.push("shows a table where there is no answer");
  return out;
}

async function main() {
  const arg = process.argv.find((x) => x.startsWith("--model="))?.slice(8);
  const models = ASK_MODELS.filter((m) => (arg ? arg === "all" || m.includes(arg) : m === MODEL));
  // The table as the site shows it, price figures included.
  installFinancials((await readPublishedTable(prisma)).byTicker);
  // The running site has these cached; a script works them out from every company's prices (a minute or two).
  await ensureRiskStats({ waitMs: 240_000 });
  // One at a time: the truths read the database, and reading them first warms the cache for every model.
  const truths: Truth[] = [];
  for (const a of QUESTIONS) truths.push(await truthOf(a));
  console.log(`${QUESTIONS.length} questions, truth found for the ${QUESTIONS.filter((a) => a.top || a.cells).length} that have one.`);
  if (!process.argv.includes("--go")) {
    QUESTIONS.forEach((a, i) => (a.top || a.cells) && console.log(`- ${a.q} -> ${[...truths[i].rows, ...truths[i].cells.map((c) => `${c.name} ${c.cells.join(" ")}`)].join(", ")}`));
    console.log(`Nothing was sent. Add --go to ask ${models.join(", ")} (rough cost: Haiku 10 cents, Sonnet $3, Opus $5).`);
    return;
  }

  const report: unknown[] = [];
  const ask = async (model: AskModel) => {
    const done: { q: string; turn: AskTurn; bad: string[]; ms: number; usd: number; calls: number }[] = [];
    const one = async (i: number, turns: AskTurn[]): Promise<AskTurn> => {
      const a = QUESTIONS[i];
      const from = Date.now();
      const o = await askQuestion({ question: a.q, pageKey: a.page ?? "platform", turns, send: sendTo(model), signal: AbortSignal.timeout(60_000) });
      const turn = { q: a.q, answer: o.reply.answer, table: o.reply.table };
      const bad = wrong(a, truths[i], o.reply, o.failed);
      done.push({ q: a.q, turn, bad, ms: Date.now() - from, usd: cost(model, o.spent), calls: o.spent.calls });
      report.push({ model, q: a.q, page: a.page, bad, problems: o.problems, ...o.reply, ms: Date.now() - from, spent: o.spent });
      return turn;
    };
    // The first question alone, so the rest read its cached prompt; a follow-up goes right after its question.
    await one(0, []);
    const queue = QUESTIONS.map((_, i) => i).filter((i) => i > 0 && !QUESTIONS[i].followsLast);
    await Promise.all(
      Array.from({ length: AT_ONCE }, async () => {
        for (let i = queue.shift(); i != null; i = queue.shift()) {
          const turn = await one(i, []);
          if (QUESTIONS[i + 1]?.followsLast) await one(i + 1, [turn]);
        }
      }),
    );
    const ms = done.map((d) => d.ms).sort((x, y) => x - y);
    const usd = done.reduce((s, d) => s + d.usd, 0);
    return { model, right: done.filter((d) => !d.bad.length).length, of: done.length, "typical wait": `${(ms[ms.length >> 1] / 1000).toFixed(1)}s`, "slowest tenth": `${(ms[Math.floor(ms.length * 0.9)] / 1000).toFixed(1)}s`, total: `$${usd.toFixed(2)}`, "per question": `$${(usd / done.length).toFixed(4)}`, "questions for $100": Math.round((100 * done.length) / usd), bad: done.filter((d) => d.bad.length) };
  };
  // One model after another, so each is timed on its own.
  const results: Awaited<ReturnType<typeof ask>>[] = [];
  for (const m of models) results.push(await ask(m));
  console.table(results.map((r) => ({ ...r, bad: r.bad.length })));
  for (const r of results) for (const b of r.bad) console.log(`${r.model} | ${b.q} | ${b.bad.join("; ")}`);
  writeFileSync("ask-compare.json", JSON.stringify(report, null, 1));
  console.log("Every answer is in ask-compare.json.");
}
main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
