// One typed question, start to finish: the model looks things up, writes a short answer, and the answer is
// shown only if it passes ./check.ts. One rewrite is allowed; after that, or on any API trouble, the reader
// gets links to the pages that answer it. No question text is stored or logged.
import { fmtDay } from "../format";
import { istIsoDate } from "../ist";
import { LEAD_BY, opensOnALack, problemsWith, takesBack } from "./check";
import { runTool, stepFor, type Msg, type Reply, type Send } from "./claude";
import { buildContext } from "./contexts";
import { findKeys, hrefForKey } from "./find";
import { guideTopic } from "./guide";
import { coveredNames } from "./names";
import { MAX_TURNS, type AskLink, type AskReply, type AskTable, type AskTurn, type Own } from "./types";

const MAX_ROUNDS = 5;
const MAX_CALLS = 8;
const MAX_LINKS = 4;

export type Spent = { calls: number; input: number; cachedInput: number; cacheWrites: number; output: number };
export type Outcome = { reply: AskReply; spent: Spent; /** Why there is no AI answer: "api", "refusal", "checks"... */ failed: string | null; problems: string[] };

/** The pages a question is about, as links: what a reader gets when there is no AI answer. */
export function pageLinks(question: string, pageKey: string): AskLink[] {
  const links = findKeys(question, pageKey).flatMap((key): AskLink[] => {
    if (key === "platform") return [];
    const title = key.startsWith("guide:") ? guideTopic(key.slice(6))?.title : buildContext(key)?.title;
    return title ? [{ title, href: hrefForKey(key) }] : [];
  });
  return links.length ? links : [{ title: "All industries and policies", href: "/docs" }, { title: "Companies A-Z", href: "/companies" }];
}

export function pagesReply(question: string, pageKey: string, note: string): AskReply {
  return { answer: "", ai: false, table: null, links: pageLinks(question, pageKey), followups: [], note };
}

const rowsOf = (t: AskTable): string[] => [`${t.title}${t.asOf ? `, as of ${t.asOf}` : ""}`, ...t.rows.map((r) => [r.name, ...r.cells.map((c, i) => `${t.columns[i + 1]} ${c}`)].join(" | ")), ...(t.note ? [t.note] : [])];

/** Earlier exchanges as messages, each answer with the table shown under it. */
function history(turns: AskTurn[]): { messages: Msg[]; facts: string[]; names: string[]; baskets: string[] } {
  const kept = turns.slice(-MAX_TURNS);
  return {
    messages: kept.flatMap((t): Msg[] => [
      { role: "user", content: t.q },
      { role: "assistant", content: [t.answer || "I could not answer that one.", ...(t.table ? ["Table shown:", ...rowsOf(t.table)] : [])].join("\n") },
    ]),
    facts: kept.flatMap((t) => [asFact(t.answer), ...(t.table ? rowsOf(t.table) : [])]),
    // Industry tables name industries, which are not companies: only rows that link to a company page count.
    names: kept.flatMap((t) => t.table?.rows.filter((r) => r.href?.startsWith("/company/")).map((r) => r.name) ?? []),
    baskets: kept.flatMap((t) => [...(t.table?.rows.filter((r) => r.href?.startsWith("/baskets/")).map((r) => r.name) ?? []), ...(/^(.+), stock by stock$/.exec(t.table?.title ?? "")?.slice(1) ?? [])]),
  };
}

/** An earlier answer as a fact, with the sign that `tidy` took off put back. */
export const asFact = (answer: string) => answer.replace(/\b(ahead|behind)\b([^.;,]{0,40}?\bby )(?=\d)/gi, (_, word: string, by: string) => `${word}${by}${word.toLowerCase() === "ahead" ? "+" : "−"}`);

/** The checked answer as it is shown: "behind the Nifty 50 by −2.8 pts" says the minus twice, and a hyphen is no minus sign. */
export const tidy = (answer: string) =>
  answer.replace(LEAD_BY, "$1$2").replace(/(^|[\s(])-(?=₹?\d)/g, "$1−");

type Written = { answer: string; table: string; followups: string[] };
function parse(r: Reply): Written | null {
  const body = r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  try {
    const v = JSON.parse(body) as Partial<Written>;
    if (typeof v.answer !== "string") return null;
    return { answer: v.answer.replace(/\s+/g, " ").trim(), table: typeof v.table === "string" ? v.table : "", followups: Array.isArray(v.followups) ? v.followups.filter((x) => typeof x === "string") : [] };
  } catch {
    return null;
  }
}

/** Follow-ups go straight back in as questions, so they are short, plain and free of advice and figures. */
const goodFollowups = (xs: string[], asked: string, baskets: string[]) =>
  [...new Set(xs.map((x) => x.trim()))].filter((x) => x.length > 8 && x.length <= 90 && x.toLowerCase() !== asked.toLowerCase() && !/\bshould (?:i|we|you|one)\b/i.test(x) && !problemsWith(x, { facts: [], names: [], baskets, question: "" }).length).slice(0, 2);

export async function askQuestion(o: { question: string; pageKey: string; turns: AskTurn[]; send: Send; signal: AbortSignal; onStep?: (s: string) => void; now?: Date; /** The signed-in reader's watchlist and baskets, read only if a lookup asks for them. */ own?: Own }): Promise<Outcome> {
  const { question, pageKey, send, signal } = o;
  const past = history(o.turns);
  const page = buildContext(pageKey);
  const spent: Spent = { calls: 0, input: 0, cachedInput: 0, cacheWrites: 0, output: 0 };
  const facts = [...past.facts];
  const names = [...past.names];
  const baskets = [...past.baskets];
  const tables = new Map<string, AskTable>();
  const links = new Map<string, AskLink>();
  let problems: string[] = [];
  // An answer that passed every check but opens on what is missing: shown if its rewrite turns out worse.
  let fallback: AskReply | null = null;

  const give = (failed: string, note: string): Outcome => (fallback ? { reply: fallback, spent, failed: null, problems: [] } : { reply: pagesReply(question, pageKey, note), spent, failed, problems });
  const BUSY = "AI answers aren't available right now. These pages cover your question.";
  const UNSURE = "These pages cover your question best. For a written answer, try asking it another way.";

  const today = fmtDay(istIsoDate((o.now ?? new Date()).getTime()));
  const messages: Msg[] = [
    ...past.messages,
    { role: "user", content: `<context>Today is ${today} in India. The reader has this page open: ${page ? `${page.title} (${pageKey})` : "the home page"}.</context>\n<question>${question.replace(/[<>]/g, " ")}</question>` },
  ];

  let looked = 0;
  let rewrites = 0;
  let resends = 0;
  // Lookup rounds, one rewrite with a lookup of its own, and one resend.
  for (let round = 0; round < MAX_ROUNDS + 3; round++) {
    let r: Reply;
    try {
      r = await send(messages, { last: round >= MAX_ROUNDS || looked >= MAX_CALLS, signal });
    } catch (e) {
      console.error("[ask] the model call failed", e instanceof Error ? e.message.slice(0, 200) : e);
      return give("api", BUSY);
    }
    spent.calls++;
    spent.input += r.usage.input_tokens;
    spent.cachedInput += r.usage.cache_read_input_tokens ?? 0;
    spent.cacheWrites += r.usage.cache_creation_input_tokens ?? 0;
    spent.output += r.usage.output_tokens;

    if (r.stop_reason === "refusal") return give("refusal", "NextResearch Intel is here for Indian companies, industries and markets. These pages are a good place to start.");
    if (r.stop_reason === "schema_enforcement_failed" && resends++ === 0) continue;
    if (r.stop_reason === "tool_use") {
      const uses = r.content.filter((b) => b.type === "tool_use");
      messages.push({ role: "assistant", content: r.content } as Msg);
      const results = await Promise.all(
        uses.map(async (u, n) => {
          if (looked + n >= MAX_CALLS) return { u, got: null };
          o.onStep?.(stepFor(u.name, (u.input ?? {}) as Record<string, unknown>));
          return { u, got: await runTool(u.name, u.input, o.own) };
        }),
      );
      looked += uses.length;
      messages.push({
        role: "user",
        content: results.map(({ u, got }) => {
          if (!got) return { type: "tool_result" as const, tool_use_id: u.id, content: "No more lookups for this question: answer from what you have.", is_error: true };
          facts.push(...got.facts);
          names.push(...got.names);
          baskets.push(...(got.baskets ?? []));
          got.links.forEach((l) => links.set(l.href, l));
          let id = "";
          if (got.table) tables.set((id = `t${tables.size + 1}`), got.table);
          return { type: "tool_result" as const, tool_use_id: u.id, content: [...(id ? [`Table id: ${id}`] : []), ...got.facts].join("\n") };
        }),
      });
      continue;
    }
    if (r.stop_reason !== "end_turn") return give(String(r.stop_reason), UNSURE);

    const w = parse(r);
    problems = w ? problemsWith(w.answer, { facts, names, baskets, covered: coveredNames(), question }).concat((past.messages.length ? takesBack(w.answer, question) : null) ?? []) : ["The reply was not in the asked-for form."];
    if (w && !problems.length) {
      const reply: AskReply = { answer: tidy(w.answer), ai: true, table: tables.get(w.table) ?? null, links: [...links.values()].slice(0, MAX_LINKS), followups: goodFollowups(w.followups, question, baskets), note: null };
      const lack = rewrites === 0 ? opensOnALack(w.answer, question) : null;
      if (!lack) return { reply, spent, failed: null, problems: [] };
      fallback = reply;
      problems = [lack];
    }
    if (rewrites++ > 0) return give("checks", UNSURE);
    messages.push({ role: "assistant", content: r.content } as Msg);
    messages.push({ role: "user", content: `That answer can't be shown to the reader:\n${problems.map((p) => `- ${p}`).join("\n")}\nWrite it again with only figures the lookups gave, each in a sentence naming its company, and general knowledge in words alone. Look something up if you need to. Don't mention this message.` });
  }
  return give("rounds", UNSURE);
}
