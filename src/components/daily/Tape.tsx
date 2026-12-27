import type { TapePart } from "@/lib/daily/types";
import { CompanyName, Head, Label, Num, Pct, Section, company, dayMid, grouped, industryName } from "./ui";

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

/** A name on the left and its figure on the right, on one ruled row. */
const PAIR = "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b border-line py-2.5";

function Mover({ ticker, pct }: { ticker: string; pct: number }) {
  const c = company(ticker);
  return (
    <div className={PAIR}>
      <span className="flex-[1_1_12em] [overflow-wrap:anywhere]">
        <CompanyName name={c.name} slug={c.slug} />
        {c.home && <Label> · {industryName(c.home)}</Label>}
      </span>
      <Pct v={pct} className="ml-auto font-semibold" />
    </div>
  );
}

/** Company names in one running line, each linked to its page. */
function Names({ tickers }: { tickers: string[] }) {
  return (
    <>
      {tickers.map((t, i) => {
        const c = company(t);
        return (
          <span key={t}>
            {i > 0 && ", "}
            <CompanyName name={c.name} slug={c.slug} />
          </span>
        );
      })}
    </>
  );
}

/** 52-week highs grouped by industry (small groups under "Others"): one line of names per industry. */
function Highs({ highs }: { highs: TapePart["highs"] }) {
  const sorted = [...highs].sort((a, b) => b.count - a.count || a.sectorSlug.localeCompare(b.sectorSlug));
  const big = sorted.filter((h) => h.count >= GROUP_MIN);
  const rest = sorted.filter((h) => h.count < GROUP_MIN).flatMap((h) => h.tickers);
  const groups = [...big.map((h) => ({ name: industryName(h.sectorSlug), tickers: h.tickers })), ...(rest.length ? [{ name: "Others", tickers: rest }] : [])];
  return (
    <>
      {groups.map((g) => (
        <p key={g.name} className="border-b border-line py-2.5 [overflow-wrap:anywhere]">
          <b className="font-semibold">{g.name}</b> <Num className="text-ink-soft">{g.tickers.length}</Num>
          {": "}
          <Names tickers={g.tickers} />
        </p>
      ))}
    </>
  );
}

/** Highs, lows and volume among covered companies on the covered day; gains and falls. Two columns where the section is wide enough, one where it sits in a column of the page. */
export function Tape({ tape, covers, mine = new Set<string>() }: { tape: TapePart; covers: string; mine?: ReadonlySet<string> }) {
  const highs = tape.highs.reduce((s, h) => s + h.count, 0);
  const lows = tape.lows.reduce((s, h) => s + h.count, 0);
  const lowNames = tape.lows.flatMap((h) => h.tickers);
  const spikes = pickSpikes(tape.spikes, mine);
  const anyRoundTrip = spikes.some((s) => s.roundTrip);
  return (
    <Section id="tape" title="Highs, lows and volume" sub={`Covered companies on ${dayMid(covers)}`}>
      <div className="grid grid-cols-1 gap-x-12 gap-y-6 @3xl:grid-cols-2">
        <div className="min-w-0">
          <Head>
            {plural(highs, "new 52-week high", "new 52-week highs")}, {plural(lows, "new low", "new lows")}
          </Head>
          {highs > 0 ? <Highs highs={tape.highs} /> : <p className="border-b border-line py-2.5 text-ink-soft">No covered company closed at a 52-week high.</p>}
          {lowNames.length > 0 && (
            <p className="border-b border-line py-2.5 [overflow-wrap:anywhere]">
              <b className="font-semibold">New lows</b> <Num className="text-ink-soft">{lowNames.length}</Num>
              {": "}
              <Names tickers={lowNames} />
            </p>
          )}
        </div>
        <div className="min-w-0">
          <Head>
            Volume spikes: {plural(tape.spikes.length, "stock", "stocks")} traded 3× their 20-day average
            {spikes.length < tape.spikes.length && ` (${spikes.length} of ${tape.spikes.length} shown)`}
          </Head>
          {spikes.length ? (
            spikes.map((s) => {
              const c = company(s.ticker);
              return (
                <div key={s.ticker} className={PAIR}>
                  <span className="flex-[1_1_12em] [overflow-wrap:anywhere]">
                    <CompanyName name={c.name} slug={c.slug} />
                    {s.roundTrip && (
                      <Label>
                        {" "}
                        <span title="Same-day round-trip bulk deals" className="whitespace-nowrap">
                          · round trip
                        </span>
                      </Label>
                    )}
                  </span>
                  <Num className="ml-auto font-semibold">{grouped(s.multiple, s.multiple < 10 ? 1 : 0)}×</Num>
                </div>
              );
            })
          ) : (
            <p className="border-b border-line py-2.5 text-ink-soft">No covered company traded three times its usual volume.</p>
          )}
          {anyRoundTrip && <p className="mt-2 text-label text-ink-soft">Marked &ldquo;round trip&rdquo;: the spike came from same-day buy-and-sell bulk deals by trading firms, not new owners.</p>}
        </div>
        {tape.gainers.length > 0 && (
          <div className="min-w-0">
            <Head>Biggest gains in covered companies</Head>
            {tape.gainers.map((g) => (
              <Mover key={g.ticker} {...g} />
            ))}
          </div>
        )}
        {tape.fallers.length > 0 && (
          <div className="min-w-0">
            <Head>Biggest falls in covered companies</Head>
            {tape.fallers.map((g) => (
              <Mover key={g.ticker} {...g} />
            ))}
          </div>
        )}
      </div>
    </Section>
  );
}
