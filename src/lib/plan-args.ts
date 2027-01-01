// What scripts/plan.ts was asked to do, checked before it touches the database.
export type PlanArgs = { cmd: "list" } | { cmd: "remove"; emails: string[]; write: boolean } | { cmd: "set"; emails: string[]; firm: string | null; lastDay: string | null; write: boolean };

const realDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

export function parsePlanArgs(argv: string[]): PlanArgs | { error: string } {
  const [cmd, ...rest] = argv;
  if (cmd === "list" && !rest.length) return { cmd };
  if (cmd !== "set" && cmd !== "remove") return { error: "Use: list, set or remove (see the top of scripts/plan.ts)" };
  const emails: string[] = [];
  let firm: string | null = null;
  let until: string | null = null;
  let write = false;
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--write") write = true;
    else if (cmd === "set" && (a === "--firm" || a === "--until")) {
      const v = rest[++i]?.trim();
      if (!v || v.startsWith("--")) return { error: `${a} needs a value` };
      if (a === "--firm") firm = v;
      else until = v;
    } else if (/^[^\s@-][^\s@]*@[^\s@]+\.[^\s@]+$/.test(a)) emails.push(a.toLowerCase());
    else return { error: `Not an email address or a known option: ${a}` };
  }
  if (!emails.length) return { error: "Name at least one account by its email address" };
  const people = [...new Set(emails)];
  if (cmd === "remove") return { cmd, emails: people, write };
  if (!until) return { error: 'Say when Pro ends: --until 2027-06-30, or "--until none"' };
  if (until !== "none" && !realDay(until)) return { error: `--until is a day like 2027-06-30, not ${until}` };
  return { cmd, emails: people, firm, lastDay: until === "none" ? null : until, write };
}
