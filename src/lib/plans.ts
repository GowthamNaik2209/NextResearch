// The plans: what each costs, what it includes and how long Pro stays free. The pricing page, the "Pro"
// tags, the account menu, the terms, the home page's questions and NextResearch Intel's help all read
// this file, so a price, date or limit changes here only. The Free limits are built but switched off
// (limitsOn), and nothing is charged on the site yet (docs/PLANS.md).
import { DAILY_LIMIT } from "./assistant/types";
import { MAX_BASKETS_PER_USER } from "./baskets/limits";

/** The last day Pro is free for everyone, IST. Move this one date to extend the free period. */
export const PRO_FREE_UNTIL = "2027-03-31";

/** Rupees a month; Firms per seat. `regular` is the price after the launch offer, shown struck through. */
export const PRICES = {
  pro: { launch: 399, regular: 899 },
  firm: { launch: 1249, regular: 2500 },
} as const;

export const FREE_LIMITS = { baskets: 3, questions: 5 } as const;
export const PRO_LIMITS = { baskets: MAX_BASKETS_PER_USER, questions: DAILY_LIMIT } as const;

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export const proFreeNow = (now = new Date()) => now.getTime() < Date.parse(`${PRO_FREE_UNTIL}T00:00:00+05:30`) + 86_400_000;

const longDay = (iso: string) => new Date(`${iso}T12:00:00+05:30`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
const UNTIL = longDay(PRO_FREE_UNTIL);

/**
 * Whether the Free plan's limits apply. Two things must both be true: the free period is over, and the
 * switch NEXT_PUBLIC_PLAN_LIMITS=1 is set in Vercel (it takes a redeploy). The date alone never locks anyone out.
 */
export const limitsOn = (now = new Date()) => process.env.NEXT_PUBLIC_PLAN_LIMITS === "1" && !proFreeNow(now);

/** An account's plan as the features ask for it (src/lib/plan.ts). */
export type Access = {
  pro: boolean;
  /** False while the limits are off: everyone has Pro. */
  enforced: boolean;
  firm: string | null;
  /** The last day of Pro, "2027-06-30"; null with no end date, on Free, or while the limits are off. */
  lastDay: string | null;
};

export const limitsFor = (a: Pick<Access, "pro">) => (a.pro ? PRO_LIMITS : FREE_LIMITS);

/** What someone on Free is told when they try a Pro feature: "Excel downloads are part of Pro. ..." */
export const proNeeded = (what: string) => `${what} part of NextResearch Pro. See the Pricing page for what it includes.`;

/** "free until 31 March 2027"; then "free for now" until the limits are switched on; then the price. */
export const proStatus = (now = new Date()) => (proFreeNow(now) ? `free until ${UNTIL}` : limitsOn(now) ? `${rupees(PRICES.pro.launch)} a month` : "free for now");

/** The account menu's line. */
export function planLine(a: Access | null, now = new Date()): string {
  if (!limitsOn(now)) return `Pro, ${proStatus(now)}`;
  if (!a) return "Plans and pricing";
  if (!a.pro) return "Free plan. See Pro";
  const by = a.firm ? `Pro with ${a.firm}` : "Pro";
  return a.lastDay ? `${by}, until ${longDay(a.lastDay)}` : by;
}

/** What Pro costs, in two sentences, for the terms, the home page and Intel's help. */
export const proPriceLine = (now = new Date()) =>
  limitsOn(now)
    ? `NextResearch Pro costs ${rupees(PRICES.pro.launch)} a month at the launch price. The Free plan stays free.`
    : `NextResearch Pro is ${proStatus(now)}, for everyone. After that it will cost ${rupees(PRICES.pro.launch)} a month at the launch price, and the Free plan stays free.`;

/** The pricing page's questions. */
export const planFaq = (now = new Date()) => [
  {
    q: limitsOn(now) ? "Was I moved to a paid plan when the free period ended?" : "Will I be charged when the free period ends?",
    a: limitsOn(now) ? "No. Accounts without a paid plan are on Free, and nobody was charged." : "No. We do not ask for card details now, and nobody is moved to a paid plan automatically. When the free period ends, you choose Pro or stay on Free.",
  },
  {
    q: "What happens to what I have saved?",
    a: `It stays. If you have more than ${FREE_LIMITS.baskets} baskets and choose Free, we will not delete any. You will not be able to add more until you are under the limit.`,
  },
  ...(limitsOn(now) ? [] : [{ q: "What is free today?", a: `Everything. Pro is ${proStatus(now)}, so you can use all of it with a free account.` }]),
  {
    q: "Does paying get me stock tips?",
    a: "No. Pro gives you more research tools, not recommendations. NextResearch is not registered with SEBI as a research analyst or investment adviser, and nothing on the site is investment advice.",
  },
  { q: "Is tax included?", a: "If any tax applies, we will show the full amount before you pay." },
];
