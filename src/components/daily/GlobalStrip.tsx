import type { GlobalRow } from "@/lib/daily/types";
import { signedPct } from "@/lib/daily/format";
import { CELL, Label, MINUS, Num, RULED, Signed, grouped, weekday } from "./ui";

function value(r: GlobalRow): string {
  const v = r.value!;
  if (r.unit === "%") return `${v.toFixed(2)}%`;
  if (r.unit === "₹") return `₹${grouped(v, 2)}`;
  if (r.unit.startsWith("$")) return `$${grouped(v, v >= 1000 ? 0 : 2)}`;
  return grouped(v, 0);
}

/** The day's change line: yields in basis points, the rupee as the rupee's own move, US rows with their session day. */
function change(r: GlobalRow, covers: string): { text: string; v: number } {
  const when = r.day && r.day !== covers ? `, ${weekday(r.day)}` : "";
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

/** Commodities, the rupee, US and UK markets and the repo rate, read at the night's build. */
export function GlobalStrip({ rows, covers }: { rows: GlobalRow[]; covers: string }) {
  const shown = rows.filter((r) => r.value != null && Number.isFinite(r.value));
  if (!shown.length) return null;
  const usDay = rows.find((r) => r.key === "sp500" && r.day && r.day !== covers)?.day;
  return (
    <div className="text-left">
      <div className="overflow-hidden">
        <dl className={`${RULED} grid-cols-2 sm:grid-cols-4 lg:grid-cols-8`}>
        {shown.map((r) => {
          const c = change(r, covers);
          return (
            <div key={r.key} className={CELL}>
              <dt>
                <Label>{r.label}</Label>
              </dt>
              <dd className="m-0">
                <Num className="block text-body font-medium">{value(r)}</Num>
                {c.text === "not read" || c.text === "policy rate" ? <Label>{c.text}</Label> : <Signed text={c.text} v={c.v} className="text-label" />}
              </dd>
            </div>
          );
        })}
        </dl>
      </div>
      <p className="pt-1.5 text-label text-ink-soft">
        Commodities, the rupee and the FTSE as read at the night&apos;s build.{" "}
        {usDay ? `US markets show ${weekday(usDay)}'s close: the US session on the covered day is still open when the edition is built.` : ""}
      </p>
    </div>
  );
}
