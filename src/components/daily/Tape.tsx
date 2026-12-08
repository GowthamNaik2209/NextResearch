import type { TapePart } from "@/lib/daily/types";
import { CompanyName, Kicker, Label, Num, Pct, Section, company, dayMid, grouped, industryName } from "./ui";

/** Volume spikes listed; the heading says "N of M shown" when there are more. */
export const SPIKES_SHOWN = 8;

/** The spikes to list: the biggest `cap`, but a reader's own stock that made the set always makes the list (in place of the smallest). Order stays biggest first. */
export function pickSpikes<T extends { ticker: string }>(spikes: T[], mine: ReadonlySet<string>, cap: number = SPIKES_SHOWN): T[] {
  if (spikes.length <= cap) return spikes;
  const own = spikes.filter((s) => mine.has(s.ticker)).slice(0, cap);
  const keep = new Set(own);
  for (const s of spikes) {
    if (keep.size >= cap) break;
    keep.add(s);
  }
  return spikes.filter((s) => keep.has(s));
}
/** An industry with fewer new highs than this joins "Others". */
const GROUP_MIN = 2;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function Mover({ ticker, pct }: { ticker: string; pct: number }) {
  const c = company(ticker);
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-dashed border-line py-1.5">
      <span className="flex-[1_1_12em] [overflow-wrap:anywhere]">
        <CompanyName name={c.name} slug={c.slug} />
        {c.home && <Label> · {industryName(c.home)}</Label>}
      </span>
      <Pct v={pct} className="ml-auto" />
    </div>
  );
}

/** 52-week highs grouped by industry (small groups under "Others"), as name chips. */
function Highs({ highs }: { highs: TapePart["highs"] }) {
  const sorted = [...highs].sort((a, b) => b.count - a.count || a.sectorSlug.localeCompare(b.sectorSlug));
  const big = sorted.filter((h) => h.count >= GROUP_MIN);
  const rest = sorted.filter((h) => h.count < GROUP_MIN).flatMap((h) => h.tickers);
  const groups = [...big.map((h) => ({ name: industryName(h.sectorSlug), tickers: h.tickers })), ...(rest.length ? [{ name: "Others", tickers: rest }] : [])];
  return (
    <>
      {groups.map((g) => (
        <div key={g.name}>
          <p className="mt-2.5">
            <b>{g.name}</b> <Num className="text-ink-soft">{g.tickers.length}</Num>
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {g.tickers.map((t) => {
              const c = company(t);
              return (
                <span key={t} className="rounded-full border border-line px-2.5 py-0.5 text-label [overflow-wrap:anywhere]">
                  <CompanyName name={c.name} slug={c.slug} />
                </span>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}

/** Highs, lows and volume among covered companies on the covered day; gains and falls. */
export function Tape({ tape, covers, mine = new Set<string>() }: { tape: TapePart; covers: string; mine?: ReadonlySet<string> }) {
  const highs = tape.highs.reduce((s, h) => s + h.count, 0);
  const lows = tape.lows.reduce((s, h) => s + h.count, 0);
  const lowNames = tape.lows.flatMap((h) => h.tickers);
  const spikes = pickSpikes(tape.spikes, mine);
  const anyRoundTrip = spikes.some((s) => s.roundTrip);
  return (
    <Section id="tape" title="Highs, lows and volume" sub={`Covered companies on ${dayMid(covers)}`}>
      <div className="grid grid-cols-1 gap-7 sm:grid-cols-2">
        <div>
          <Kicker>
            {plural(highs, "new 52-week high", "new 52-week highs")}, {plural(lows, "new low", "new lows")}
          </Kicker>
          {highs > 0 ? <Highs highs={tape.highs} /> : <p className="text-ink-soft">No covered company closed at a 52-week high.</p>}
          {lowNames.length > 0 && (
            <p className="mt-2.5 [overflow-wrap:anywhere]">
              <Label>New lows: </Label>
              {lowNames.map((t, i) => {
                const c = company(t);
                return (
                  <span key={t}>
                    {i > 0 && ", "}
                    <CompanyName name={c.name} slug={c.slug} />
                  </span>
                );
              })}
            </p>
          )}
        </div>
        <div>
          <Kicker>
            Volume spikes: {plural(tape.spikes.length, "stock", "stocks")} traded 3× their 20-day average
            {spikes.length < tape.spikes.length && ` (${spikes.length} of ${tape.spikes.length} shown)`}
          </Kicker>
          {spikes.length ? (
            spikes.map((s) => {
              const c = company(s.ticker);
              return (
                <div key={s.ticker} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-dashed border-line py-1.5">
                  <span className="flex-[1_1_12em] [overflow-wrap:anywhere]">
                    <CompanyName name={c.name} slug={c.slug} />
                    {s.roundTrip && (
                      <Label>
                        {" "}
                        <span title="Same-day round-trip bulk deals" className="whitespace-nowrap">
                          ↻ round trip
                        </span>
                      </Label>
                    )}
                  </span>
                  <Num className="ml-auto text-ink-soft">{grouped(s.multiple, s.multiple < 10 ? 1 : 0)}×</Num>
                </div>
              );
            })
          ) : (
            <p className="text-ink-soft">No covered company traded three times its usual volume.</p>
          )}
          {anyRoundTrip && <p className="mt-2 text-label text-ink-soft">Marked &ldquo;round trip&rdquo;: the spike came from same-day buy-and-sell bulk deals by trading firms, not new owners.</p>}
        </div>
      </div>
      {(tape.gainers.length > 0 || tape.fallers.length > 0) && (
        <div className="mt-6 grid grid-cols-1 gap-7 sm:grid-cols-2">
          <div>
            <Kicker>Biggest gains in covered companies</Kicker>
            {tape.gainers.map((g) => (
              <Mover key={g.ticker} {...g} />
            ))}
          </div>
          <div>
            <Kicker>Biggest falls in covered companies</Kicker>
            {tape.fallers.map((g) => (
              <Mover key={g.ticker} {...g} />
            ))}
          </div>
        </div>
      )}
    </Section>
  );
}
