import type { GlobalRow } from "@/lib/daily/types";
import { signedPct } from "@/lib/daily/format";
import { Label, MINUS, Num, Signed, dayOfIso, grouped, timeOf, weekday } from "./ui";

function value(r: GlobalRow): string {
  const v = r.value!;
  if (r.unit === "%") return `${v.toFixed(2)}%`;
  if (r.unit === "₹") return `₹${grouped(v, 2)}`;
  if (r.unit.startsWith("$")) return `$${grouped(v, v >= 1000 ? 0 : 2)}`;
  return grouped(v, 0);
}

/** The US rows: their bars are New York sessions, a day behind the rest when read in the Indian morning. */
const US_KEYS = new Set(["us10y", "sp500", "nasdaq"]);

/**
 * The day's change line: yields in basis points, the rupee as the rupee's own move. A row's weekday is added
 * when it is not from the day the reader would take it for (`expected`): the covered day at the build, and
 * after a re-read the newest day among its own group, so a row kept from an earlier reading says so.
 */
function change(r: GlobalRow, expected: string | undefined): { text: string; v: number } {
  const when = r.day && r.day !== expected ? `, ${weekday(r.day)}` : "";
  if (r.key === "repo") return { text: "policy rate", v: 0 };
  if (r.change == null || !Number.isFinite(r.change)) return { text: "not read", v: 0 };
  if (r.unit === "%") {
    const bp = Math.round(r.change * 100);
    return { text: `${bp === 0 ? "0" : `${bp > 0 ? "+" : MINUS}${Math.abs(bp)}`} bp${when}`, v: bp };
  }
  // USD/INR up means the rupee fell: say what happened to the rupee.
  if (r.key === "usdinr") return { text: `rupee ${signedPct(-r.change, 2)}${when}`, v: -r.change };
  return { text: `${signedPct(r.change, 2)}${when}`, v: r.change };
}

const newest = (rows: GlobalRow[]) => rows.reduce<string | undefined>((m, r) => (r.day && (!m || r.day > m) ? r.day : m), undefined);

/**
 * Commodities, the rupee, US and UK markets and the repo rate: read at the night's build, then again every
 * hour while the edition is the latest one. `at`: when a re-read last changed a figure. `latest`: this is
 * the newest edition, the one still being re-read.
 */
export function GlobalStrip({ rows, covers, at, latest = false }: { rows: GlobalRow[]; covers: string; at?: string; latest?: boolean }) {
  const shown = rows.filter((r) => r.value != null && Number.isFinite(r.value));
  if (!shown.length) return null;
  const readAt = at ? timeOf(at) : null;
  const reread = !!readAt;
  const us = rows.find((r) => r.key === "sp500" && r.day)?.day;
  const usDay = reread ? us : us !== covers ? us : undefined;
  const usNewest = newest(shown.filter((r) => US_KEYS.has(r.key)));
  const otherNewest = newest(shown.filter((r) => !US_KEYS.has(r.key)));
  const usNote = usDay ? ` US markets show ${weekday(usDay)}'s close.` : "";
  return (
    <div>
      <dl className="grid grid-cols-2 gap-x-[18px] border-t border-ink sm:grid-cols-4 xl:grid-cols-8">
        {shown.map((r) => {
          const c = change(r, !reread ? covers : US_KEYS.has(r.key) ? usNewest : otherNewest);
          return (
            <div key={r.key} className="min-w-0 border-b border-line py-3">
              <dt>
                <Label>{r.label}</Label>
              </dt>
              <dd className="m-0">
                <Num className="block text-story font-semibold">{value(r)}</Num>
                {c.text === "not read" || c.text === "policy rate" ? (
                  <Label className="font-semibold">{c.text}</Label>
                ) : (
                  <Signed text={c.text} v={c.v} className="text-label font-semibold" />
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="pt-2 text-label text-ink-soft">
        {reread
          ? latest
            ? `Checked every hour: figures last changed at ${readAt} IST, ${dayOfIso(at!)}.${usNote}`
            : `Figures as last read at ${readAt} IST, ${dayOfIso(at!)}.${usNote}`
          : `Commodities, the rupee and the FTSE as read at the night's build. ${usDay ? `US markets show ${weekday(usDay)}'s close: the US session on the covered day is still open when the edition is built.` : ""}`}
      </p>
    </div>
  );
}
