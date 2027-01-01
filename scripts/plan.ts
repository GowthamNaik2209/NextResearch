// Gives accounts NextResearch Pro by hand (table AccountPlan, docs/PLANS.md): a firm's people once it has
// paid its invoice, or one person. Everyone must have signed up first.
//   npx tsx scripts/plan.ts list
//   npx tsx scripts/plan.ts set a@firm.com b@firm.com --until 2027-06-30 --firm "Firm name"   dry run
//   npx tsx scripts/plan.ts set ... --write                                                  saves it
//   npx tsx scripts/plan.ts remove a@firm.com [--write]
// --until is the last day of Pro, IST, included; "--until none" means no end date. Setting an account again replaces
// its plan. Without --write nothing is saved. Staging and production share one database, so --write is live.
import { databaseLabel, scriptPrisma } from "./db";
import { parsePlanArgs } from "../src/lib/plan-args";

const args = parsePlanArgs(process.argv.slice(2));
if ("error" in args) {
  console.error(args.error);
  process.exit(1);
}
const prisma = scriptPrisma();
const dayOf = (d: Date | null) => d?.toISOString().slice(0, 10) ?? "no end date";

async function main() {
  if ("error" in args) return;
  console.log(`Database: ${databaseLabel()}`);
  if (args.cmd === "list") {
    const rows = await prisma.accountPlan.findMany({ include: { user: { select: { email: true } } }, orderBy: [{ firm: "asc" }, { lastDay: "asc" }] });
    for (const r of rows) console.log(`${r.firm ?? "(own plan)"}  ${r.user.email}  until ${dayOf(r.lastDay)}`);
    const seats = new Map<string, number>();
    for (const r of rows) if (r.firm) seats.set(r.firm, (seats.get(r.firm) ?? 0) + 1);
    console.log(`${rows.length} accounts with a plan.${[...seats].map(([f, n]) => ` ${f}: ${n} seats.`).join("")}`);
    return;
  }
  // The database's case-blind match treats _ and % as wildcards, so each address found is compared with the one typed.
  const people = await Promise.all(
    args.emails.map(async (email) => {
      const found = await prisma.profile.findMany({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true, email: true, plan: true } });
      return { email, row: found.find((r) => r.email.toLowerCase() === email) ?? null };
    }),
  );
  const missing = people.filter((p) => !p.row).map((p) => p.email);
  if (missing.length) {
    console.error(`No account for: ${missing.join(", ")}. They need to sign up first. Nothing was saved.`);
    process.exitCode = 1;
    return;
  }
  const rows = people.map((p) => p.row!);
  const after = args.cmd === "remove" ? "Free" : `Pro${args.firm ? ` with ${args.firm}` : ""}, until ${args.lastDay ?? "no end date"}`;
  for (const r of rows) console.log(`${r.email}: ${r.plan ? `Pro${r.plan.firm ? ` with ${r.plan.firm}` : ""}, until ${dayOf(r.plan.lastDay)}` : "Free"} -> ${after}`);
  if (!args.write) return console.log("Dry run: nothing saved. Add --write to save.");
  if (args.cmd === "remove") await prisma.accountPlan.deleteMany({ where: { userId: { in: rows.map((r) => r.id) } } });
  else {
    const data = { firm: args.firm, lastDay: args.lastDay ? new Date(`${args.lastDay}T00:00:00Z`) : null };
    await prisma.$transaction(rows.map((r) => prisma.accountPlan.upsert({ where: { userId: r.id }, create: { userId: r.id, ...data }, update: data })));
  }
  console.log(`Saved ${rows.length}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
