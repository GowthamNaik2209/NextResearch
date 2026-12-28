import { isStoryHeadline } from "@/lib/live/news";
import type { IndustryBlock } from "@/lib/daily/types";
import { CompanyName, Go, Label, Out, Pct, Section, Txt, dayMid } from "./ui";

const Following = () => <span className="ml-2 whitespace-nowrap font-sans text-label font-semibold text-accent">Following</span>;

/** The diverging bar chart of every module's 1-day move; hidden when no module has a move (a closed day).
 * Where it spans the row (640px to 1279px) its rows run in two columns, so a name stays near its bar. */
function Bars({ rows, follows, label = "Each industry's 1-day move" }: { rows: IndustryBlock[]; follows: Set<string>; label?: string }) {
  const moves = rows.map((r) => r.dayPct).filter((v): v is number => v != null && Number.isFinite(v));
  const max = Math.max(...moves.map(Math.abs), 0.01);
  return (
    <div role="list" aria-label={label} className="gap-x-12 sm:max-xl:columns-2">
      {rows.map((r) => {
        const news = r.headlines.length > 0 || r.filings.length > 0;
        const v = r.dayPct;
        const w = v == null ? 0 : (Math.abs(v) / max) * 50;
        return (
          <div role="listitem" key={r.sectorSlug} className="grid break-inside-avoid grid-cols-[minmax(0,1fr)_80px_60px] items-center gap-2 py-[3px] text-label leading-snug sm:grid-cols-[minmax(0,1fr)_110px_60px]">
            <span className={`[overflow-wrap:anywhere] ${news ? "font-semibold" : ""}`}>
              {r.name}
              {follows.has(r.sectorSlug) && <Following />}
            </span>
            <span className="relative h-3 before:absolute before:-bottom-[3px] before:-top-[3px] before:left-1/2 before:border-l before:border-ink">
              {v != null && w > 0 && (
                <i
                  className={`daily-grow absolute top-px h-2.5 ${v >= 0 ? "bg-pos" : "bg-danger"}`}
                  style={v >= 0 ? { left: "50%", width: `${w}%`, transformOrigin: "left" } : { right: "50%", width: `${w}%`, transformOrigin: "right" }}
                />
              )}
            </span>
            {v != null ? <Pct v={v} className="text-right" /> : <Label className="text-right">n/a</Label>}
          </div>
        );
      })}
    </div>
  );
}

function Block({ b, following }: { b: IndustryBlock; following: boolean }) {
  return (
    <div className="border-t border-line py-3.5">
      <h3 className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 font-display text-story font-semibold">
        <span className="[overflow-wrap:anywhere]">
          {b.name}
          {following && <Following />}
        </span>
        {b.dayPct != null && <Pct v={b.dayPct} className="ml-auto text-body font-semibold" />}
      </h3>
      {b.line && (
        <p className="my-1.5 text-ink-soft">
          <Txt>{b.line}</Txt>
        </p>
      )}
      {b.headlines.filter((h) => isStoryHeadline(h.headline, h.source)).map((h) => (
        <p key={h.url} className="my-1.5 [overflow-wrap:anywhere]">
          <Out href={h.url}>
            <Txt>{h.headline}</Txt>
          </Out>{" "}
          <Label>· {h.source}</Label>
        </p>
      ))}
      {b.filings.map((f) => (
        <p key={f.key} className="my-1.5 [overflow-wrap:anywhere]">
          <CompanyName name={f.companyName} slug={f.slug} className="font-semibold" />: <Txt>{f.subject}</Txt> <Label>· NSE filing</Label>
          {f.sizeLine && (
            <Label>
              {" "}
              · <Txt>{f.sizeLine}</Txt>
            </Label>
          )}
        </p>
      ))}
      <p className="mt-1.5">
        <Go href={`/sector/${b.sectorSlug}`}>Industry map</Go>
      </p>
    </div>
  );
}

/** Every industry and policy basket's move (followed ones first), then a block for each with news or a material filing.
 * On a closed day the chart shows the last close's moves instead (`lastMoves`), named as such. */
export function Industries({ rows, follows, covers, lastMoves }: { rows: IndustryBlock[]; follows: Set<string>; covers: string; lastMoves?: { day: string; bySlug: Record<string, number> } }) {
  const ordered = [...rows].sort((a, b) => Number(follows.has(b.sectorSlug)) - Number(follows.has(a.sectorSlug)));
  const withMove = rows.some((r) => r.dayPct != null && Number.isFinite(r.dayPct));
  // The last close's chart: the same rows with that day's move, best first, followed ones on top.
  const lastRows =
    !withMove && lastMoves
      ? rows
          .map((r) => ({ ...r, dayPct: lastMoves.bySlug[r.sectorSlug] ?? null }))
          .sort((a, b) => Number(follows.has(b.sectorSlug)) - Number(follows.has(a.sectorSlug)) || (b.dayPct ?? -Infinity) - (a.dayPct ?? -Infinity) || a.name.localeCompare(b.name))
      : [];
  const withLast = lastRows.some((r) => r.dayPct != null);
  const blocks = ordered.filter((r) => r.headlines.length > 0 || r.filings.length > 0);
  const quiet = rows.length - blocks.length;
  const quietLine = quiet
    ? `Quiet day for ${quiet} ${quiet === 1 ? "industry or policy" : "industries and policies"}: no news or material filings on ${dayMid(covers)}.`
    : "";
  return (
    <Section id="ind" title="Industries" sub={withMove ? "1-day move of each industry and policy basket · bold ones made news" : withLast ? `Markets closed · each industry and policy basket's move on the last close, ${dayMid(lastMoves!.day)}` : "News and filings by industry and policy"}>
      {/* One flow of blocks in columns (2 from 640px, 3 from 1280px), the move chart first: blocks continue
          under the chart in its column instead of leaving it empty. Below 1280px the chart spans the row. */}
      <div className="gap-x-12 sm:columns-2 xl:columns-3">
        {(withMove || withLast) && (
          <div className="mb-5 break-inside-avoid sm:[column-span:all] xl:[column-span:none]">
            {withMove ? <Bars rows={ordered} follows={follows} /> : <Bars rows={lastRows} follows={follows} label={`Each industry's move on ${dayMid(lastMoves!.day)}`} />}
          </div>
        )}
        {blocks.length ? (
          blocks.map((b) => (
            <div key={b.sectorSlug} className="break-inside-avoid">
              <Block b={b} following={follows.has(b.sectorSlug)} />
            </div>
          ))
        ) : (
          <p className="text-ink-soft">No industry or policy had news or a material filing on {dayMid(covers)}.</p>
        )}
      </div>
      {quietLine && blocks.length > 0 && <p className="mt-3.5 text-label text-ink-soft">{quietLine}</p>}
    </Section>
  );
}
