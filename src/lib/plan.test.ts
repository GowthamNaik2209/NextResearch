import { afterEach, mock, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { basketCreateError } from "@/components/baskets/NewBasketButton";
import { accountNeeds } from "@/lib/landing/account";
import { guideTopic, matchGuide } from "./assistant/guide";
import { accessFrom, accessOf, proAmong } from "./plan";
import { parsePlanArgs } from "./plan-args";
import { FREE_LIMITS, limitsFor, limitsOn, planFaq, planLine, PRO_LIMITS, proPriceLine, proStatus } from "./plans";

const before = new Date("2027-03-31T23:59:00+05:30");
const after = new Date("2027-04-01T00:00:00+05:30");
const day = (s: string) => new Date(`${s}T00:00:00Z`);

const was = process.env.NEXT_PUBLIC_PLAN_LIMITS;
afterEach(() => {
  mock.timers.reset();
  if (was === undefined) delete process.env.NEXT_PUBLIC_PLAN_LIMITS;
  else process.env.NEXT_PUBLIC_PLAN_LIMITS = was;
});
const at = (now: Date, on: boolean) => {
  mock.timers.enable({ apis: ["Date"], now });
  if (on) process.env.NEXT_PUBLIC_PLAN_LIMITS = "1";
  else delete process.env.NEXT_PUBLIC_PLAN_LIMITS;
};

test("limits need both the switch and the end of the free period", () => {
  process.env.NEXT_PUBLIC_PLAN_LIMITS = "1";
  assert.equal(limitsOn(before), false);
  assert.equal(limitsOn(after), true);
  process.env.NEXT_PUBLIC_PLAN_LIMITS = "0";
  assert.equal(limitsOn(after), false);
  delete process.env.NEXT_PUBLIC_PLAN_LIMITS;
  assert.equal(limitsOn(after), false, "the date alone locks nobody out");
});

test("while the limits are off everyone has Pro and the plan table is never read", async () => {
  const read = () => assert.fail("read the plan table");
  for (const [now, on] of [[before, true], [after, false]] as const) {
    at(now, on);
    for (const id of ["u", null]) assert.deepEqual(await accessOf(id, read), { pro: true, enforced: false, firm: null, lastDay: null });
    assert.deepEqual([...(await proAmong(["a", "b", "a"], read))], ["a", "b"]);
    mock.timers.reset();
  }
});

test("with the limits on: a running plan is Pro, none or an ended one is Free, an unreadable table is Pro", async () => {
  at(after, true);
  const rows = [
    { userId: "own", firm: null, lastDay: day("2027-04-01") },
    { userId: "firm", firm: "Acme Wealth", lastDay: null },
    { userId: "ended", firm: null, lastDay: day("2027-03-31") },
  ];
  const read = async (ids: string[]) => rows.filter((r) => ids.includes(r.userId));
  assert.equal((await accessOf("own", read)).pro, true, "the last day is included");
  assert.equal((await accessOf("firm", read)).firm, "Acme Wealth");
  for (const id of ["ended", "nobody", null]) assert.equal((await accessOf(id, read)).pro, false, String(id));
  assert.deepEqual([...(await proAmong(["own", "firm", "ended", "nobody"], read))].sort(), ["firm", "own"]);

  const quiet = mock.method(console, "error", () => {});
  const down = async () => {
    throw new Error("down");
  };
  assert.equal((await accessOf("nobody", down)).pro, true);
  assert.deepEqual([...(await proAmong(["nobody"], down))], ["nobody"]);
  assert.equal(quiet.mock.callCount(), 2, "and it is logged");
  quiet.mock.restore();
});

test("a plan's last day runs to midnight in India", () => {
  const row = { firm: null, lastDay: day("2027-06-30") };
  assert.equal(accessFrom(row, new Date("2027-06-30T23:59:00+05:30")).pro, true);
  assert.equal(accessFrom(row, new Date("2027-07-01T00:00:00+05:30")).pro, false);
});

test("each plan's limits, and what someone at the basket limit is told", () => {
  assert.deepEqual(limitsFor({ pro: false }), FREE_LIMITS);
  assert.deepEqual(limitsFor({ pro: true }), PRO_LIMITS);
  const told = (have: number) => basketCreateError({ error: "limit", max: 3, have, proMax: 50 });
  assert.equal(told(3), "The Free plan has up to 3 baskets and you have 3. Delete one to make another, or get up to 50 with Pro (see Pricing).");
  assert.equal(told(12), "The Free plan has up to 3 baskets and you have 12. Delete 10 to make another, or get up to 50 with Pro (see Pricing).");
  assert.equal(basketCreateError({ error: "limit", max: 50, have: 50 }), "You have 50 baskets, and the limit is 50. Delete one to make another.");
});

test("the site's words follow the switch", () => {
  delete process.env.NEXT_PUBLIC_PLAN_LIMITS;
  assert.equal(planLine(null, before), "Pro, free until 31 March 2027");
  assert.equal(planLine(null, after), "Pro, free for now");
  process.env.NEXT_PUBLIC_PLAN_LIMITS = "1";
  assert.match(accountNeeds(before), /use the strategy tester with its email alerts/);
  assert.match(accountNeeds(after), /The strategy tester is part of NextResearch Pro\.$/);
  assert.equal(proStatus(after), "₹399 a month");
  const a = { pro: true, enforced: true, firm: "Acme Wealth", lastDay: "2027-06-30" };
  assert.equal(planLine(a, after), "Pro with Acme Wealth, until 30 June 2027");
  assert.equal(planLine({ ...a, firm: null, lastDay: null }, after), "Pro");
  assert.equal(planLine({ ...a, pro: false }, after), "Free plan. See Pro");
  for (const s of [proPriceLine(after), ...planFaq(after).map((f) => f.a)]) assert.doesNotMatch(s, /for everyone|free for now|Everything/, s);
});

test("Intel's pricing help: plan questions only, and its status follows the date", () => {
  const ids = (q: string) => matchGuide(q).map((t) => t.id);
  for (const q of ["Does it have pricing power?", "What was the retail subscription?", "How many times was this IPO subscribed?", "Who can subscribe to this issue?"]) assert.ok(!ids(q).includes("pricing"), q);
  for (const q of ["What does NextResearch Pro cost?", "What is in the free plan?", "Is there a paid plan?"]) assert.ok(ids(q).includes("pricing"), q);
  at(before, true);
  assert.match(guideTopic("pricing")!.facts[0], /free until 31 March 2027/);
  mock.timers.reset();
  at(after, true);
  assert.match(guideTopic("pricing")!.facts[0], /costs ₹399 a month/);
});

test("every Pro feature asks the shared check", () => {
  const src = (f: string) => readFileSync(join(process.cwd(), "src", f), "utf8");
  for (const f of ["app/api/baskets/route.ts", "app/api/assistant/ask/route.ts", "app/api/signals/route.ts", "app/api/signals/hindsight/route.ts", "app/signals/(lab)/page.tsx"]) assert.match(src(f), /await accessOf\(user\.id\)/, f);
  assert.equal(src("app/api/signals/saved/route.ts").match(/await accessOf\(user\.id\)/g)?.length, 2, "saving, and turning alerts on");
  assert.equal(src("lib/signals/alerts.ts").match(/await proAmong\(/g)?.length, 2, "checking rules, and emailing");
  for (const f of ["components/protables/ProTablesView.tsx", "components/baskets/BasketDetail.tsx"]) assert.match(src(f), /if \(!\(await mayUsePro\(\)\)\) return[\s\S]*buildXlsx\(/, f);
});

test("scripts/plan.ts refuses anything unclear", () => {
  assert.deepEqual(parsePlanArgs(["set", "A@x.com", "a@x.com", "--until", "2027-06-30", "--firm", "Acme Wealth"]), { cmd: "set", emails: ["a@x.com"], firm: "Acme Wealth", lastDay: "2027-06-30", write: false });
  assert.deepEqual(parsePlanArgs(["set", "a@x.com", "--until", "none", "--write"]), { cmd: "set", emails: ["a@x.com"], firm: null, lastDay: null, write: true });
  assert.deepEqual(parsePlanArgs(["remove", "a@x.com"]), { cmd: "remove", emails: ["a@x.com"], write: false });
  for (const bad of [[], ["set"], ["set", "a@x.com"], ["set", "a@x.com", "--until", "2027-02-30"], ["set", "a@x.com", "--until"], ["set", "a@x.com", "--firm", "--write"], ["set", "nobody", "--until", "none"], ["remove", "a@x.com", "--wirte"], ["list", "x"]]) assert.ok("error" in parsePlanArgs(bad), bad.join(" "));
});
