// The question loop with a stand-in model, on the live company table: what reaches the reader when the model
// behaves, invents, gets a company wrong, is refused, breaks or won't stop looking things up.
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { askQuestion, pageLinks } from "./ask";
import { systemPrompt, TOOLS, type Msg, type Reply, type Send } from "./claude";
import { rankCompanies } from "./lookups";
import type { AskTurn } from "./types";

before(installFinancialsFromDatabase);

const usage = { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } as Reply["usage"];
const says = (answer: string, table = "", followups: string[] = []): Reply => ({ stop_reason: "end_turn", usage, content: [{ type: "text", text: JSON.stringify({ answer, table, followups }), citations: null }] as Reply["content"] });
const stops = (stop_reason: Reply["stop_reason"]): Reply => ({ stop_reason, usage, content: [] });
let n = 0;
const looks = (name: string, input: unknown): Reply => ({ stop_reason: "tool_use", usage, content: [{ type: "tool_use", id: `u${n++}`, name, input }] as unknown as Reply["content"] });
const RANK = { where: "datacenter", sort_by: "roce", order: "highest", columns: ["pe"], filters: [], layer: "", limit: 5 };

/** A model that replies from a script; `seen` is what it was sent each time. */
function script(...replies: (Reply | Error)[]) {
  const seen: { messages: Msg[]; last: boolean }[] = [];
  const send: Send = async (messages, { last }) => {
    seen.push({ messages: structuredClone(messages), last });
    const r = replies[Math.min(seen.length - 1, replies.length - 1)];
    if (r instanceof Error) throw r;
    return r;
  };
  return { send, seen };
}
const ask = (send: Send, over: { question?: string; pageKey?: string; turns?: AskTurn[]; onStep?: (s: string) => void } = {}) =>
  askQuestion({ question: "Highest ROCE in data centers?", pageKey: "platform", turns: [], send, signal: new AbortController().signal, ...over });
const top = async () => (await rankCompanies(RANK as Parameters<typeof rankCompanies>[0])).table!;

test("a checked answer goes out with our own table, links and follow-ups", async () => {
  const t = await top();
  const steps: string[] = [];
  const { send } = script(looks("rank_companies", RANK), says(`${t.rows[0].name} is highest, with a ROCE of ${t.rows[0].cells[0]}.`, "t1", ["Which of these is cheapest?", "Should you buy it?"]));
  const { reply, failed, spent } = await ask(send, { onStep: (s) => steps.push(s) });
  assert.equal(failed, null);
  assert.equal(reply.ai, true);
  assert.deepEqual(reply.table?.rows, t.rows);
  assert.equal(reply.links[0].href, "/sector/datacenter");
  assert.deepEqual(reply.followups, ["Which of these is cheapest?"]);
  assert.deepEqual(steps, ["Ranking companies in Data Center / AI Infrastructure"]);
  assert.equal(spent.calls, 2);
});

test("an invented figure is sent back once with the reason, then the fixed answer goes out", async () => {
  const t = await top();
  const { send, seen } = script(looks("rank_companies", RANK), says(`${t.rows[0].name} has a ROCE of 91.7%.`), says(`${t.rows[0].name} has a ROCE of ${t.rows[0].cells[0]}.`));
  const { reply } = await ask(send);
  assert.equal(reply.ai, true);
  assert.match(JSON.stringify(seen[2].messages.at(-1)), /91\.7%/);
});

test("two failed answers give page links, never the wrong answer", async () => {
  const t = await top();
  const { send } = script(looks("rank_companies", RANK), says(`${t.rows[1].name} has a ROCE of ${t.rows[0].cells[0]}.`));
  const { reply, failed } = await ask(send);
  assert.equal(failed, "checks");
  assert.equal(reply.ai, false);
  assert.equal(reply.answer, "");
  assert.ok(reply.links.some((l) => l.href === "/sector/datacenter"));
  assert.ok(reply.note);
});

test("no credits, a refusal, a cut-off reply or broken JSON give page links", async () => {
  for (const r of [new Error("credit balance is too low"), stops("refusal"), stops("max_tokens")]) {
    const { reply } = await ask(script(r).send);
    assert.equal(reply.ai, false);
    assert.ok(reply.links.length && reply.note);
  }
  const broken = { ...says("x"), content: [{ type: "text", text: "{oops", citations: null }] as Reply["content"] };
  assert.equal((await ask(script(broken).send)).failed, "checks");
});

test("a reply that broke the schema is asked for once more", async () => {
  const { reply, spent } = await ask(script(stops("schema_enforcement_failed"), says("NextResearch covers Indian markets only.")).send, { question: "Who won the cricket?" });
  assert.equal(reply.ai, true);
  assert.equal(spent.calls, 2);
});

test("a model that keeps looking things up is told to answer, and stops", async () => {
  const { send, seen } = script(looks("industry_returns", { period: "1Y" }));
  const { reply } = await ask(send);
  assert.equal(reply.ai, false);
  assert.ok(seen.length <= 8);
  assert.equal(seen.at(-1)!.last, true);
});

test("a follow-up carries the last answer's table, and its figures may be used again", async () => {
  const t = await top();
  const turns: AskTurn[] = [{ q: "Highest ROCE in data centers?", answer: `${t.rows[0].name} leads.`, table: t }];
  const { send, seen } = script(says(`${t.rows[1].name} trades at a P/E of ${t.rows[1].cells[1]}.`));
  const { reply } = await ask(send, { question: "What is the P/E of the second one?", turns });
  assert.equal(reply.ai, true);
  assert.match(JSON.stringify(seen[0].messages[1]), new RegExp(t.rows[1].name.replace(/[&()]/g, ".")));
});

test("an unknown or malformed lookup answers in words instead of throwing", async () => {
  const { send, seen } = script(looks("delete_everything", null), looks("rank_companies", { where: 5 }), says("NextResearch doesn't have that."));
  assert.equal((await ask(send)).reply.ai, true);
  assert.match(JSON.stringify(seen[1].messages.at(-1)), /could not be read/);
});

test("page links follow the question, and never come back empty", () => {
  assert.equal(pageLinks("is HAL expensive?", "platform")[0].href, "/company/hal");
  assert.equal(pageLinks("is it expensive?", "sector:pharma")[0].href, "/sector/pharma");
  assert.ok(pageLinks("asdf", "platform").length >= 2);
});

test("the instructions hold steady between questions and name every live industry", () => {
  assert.equal(systemPrompt(), systemPrompt());
  assert.match(systemPrompt(), /datacenter: Data Center/);
  assert.doesNotMatch(systemPrompt(), /\b20\d\d-\d\d-\d\d\b/);
  for (const t of TOOLS) assert.deepEqual([...(t.input_schema.required ?? [])].sort(), Object.keys(t.input_schema.properties as object).sort());
});

const LACK = "NextResearch has no liquidity-crunch scenario. Its closest what-if is the RBI raising rates.";
const LEADS_WELL = "A liquidity squeeze usually reaches NBFCs first, because they borrow from banks rather than from depositors.";

test("an answer that opens on what is missing is sent back once, and the better one goes out", async () => {
  const { send, seen } = script(says(LACK), says(LEADS_WELL));
  const { reply } = await ask(send, { question: "What will liquidity crunch with banks impact" });
  assert.equal(reply.answer, LEADS_WELL);
  assert.match(JSON.stringify(seen[1].messages.at(-1)), /Open on the answer itself/);
});

test("when the rewrite is no better, breaks or never comes, the reader still gets the checked answer", async () => {
  for (const second of [says(LACK), says("NBFC margins usually shrink by 91.7%."), stops("max_tokens"), stops("refusal"), new Error("timed out")]) {
    const { reply, failed, spent } = await ask(script(says(LACK), second).send, { question: "What will liquidity crunch with banks impact" });
    assert.equal(reply.ai, true);
    assert.equal(reply.answer, LACK);
    assert.equal(failed, null);
    assert.ok(spent.calls <= 2);
  }
});

test("a follow-up that withdraws the earlier reply is sent back, and never shown", async () => {
  const turns: AskTurn[] = [{ q: "What will liquidity crunch with banks impact", answer: LEADS_WELL, table: null }];
  const over = { question: "And how do banks usually fare?", turns };
  const bad = says("Banks with many small depositors usually fare better. My earlier reply was not checked, so please set that aside.");
  const { send, seen } = script(bad, says("Banks with many small depositors usually fare better."));
  assert.equal((await ask(send, over)).reply.answer, "Banks with many small depositors usually fare better.");
  assert.match(JSON.stringify(seen[1].messages.at(-1)), /answer only the new question/);
  assert.equal((await ask(script(bad, bad).send, over)).reply.ai, false);
});
