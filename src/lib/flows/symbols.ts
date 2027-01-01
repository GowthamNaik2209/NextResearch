// NSE prints a deal under the symbol the share had that day, and never goes back to change it: HDFC
// Mutual Fund's purchase of HEG on 7 Sep 2026 stays under HEG, though the share has traded as HEGAM
// since 22 Sep. So a covered company's deals are read under its old symbols too, each up to the day
// the symbol changed (NSE can give an old symbol to another company later).
//
// From NSE's list of symbol changes (nsearchives.nseindia.com/content/equities/symbolchange.csv),
// those since the stored deals begin (Dec 2021). When a covered company's ticker changes, add it here.

/** Today's ticker -> its old symbols, each with the first day of the symbol that replaced it. */
export const OLD_SYMBOLS: Record<string, [old: string, until: string][]> = {
  "360ONE": [["IIFLWAM", "2023-01-23"]],
  ABREL: [["CENTURYTEX", "2024-10-10"]],
  ACUTAAS: [["AMIORG", "2025-06-02"]],
  ADANIENSOL: [["ADANITRANS", "2023-08-24"]],
  ADOR: [["ADORWELD", "2025-04-11"]],
  AEGISLOG: [["AEGISCHEM", "2024-06-07"]],
  AGI: [["HSIL", "2022-05-11"]],
  ALLDIGI: [["ALLSEC", "2024-09-27"]],
  "ARE&M": [["AMARAJABAT", "2023-10-27"]],
  "BOSCH-HCIL": [["JCHAC", "2025-12-24"]],
  CEMPRO: [["ITDCEM", "2025-09-17"]],
  CIEINDIA: [["MAHINDCIE", "2023-06-19"]],
  COHANCE: [["SUVENPHAR", "2025-05-19"]],
  ETERNAL: [["ZOMATO", "2025-04-09"]],
  GMRAIRPORT: [["GMRINFRA", "2024-12-11"]],
  HBLENGINE: [["HBLPOWER", "2024-12-23"]],
  HEGAM: [["HEG", "2026-09-22"]],
  ICICILIFE: [["ICICIPRULI", "2026-10-23"]],
  IIFLCAPS: [["IIFLSEC", "2024-12-03"]],
  JSWDULUX: [["AKZOINDIA", "2026-04-15"]],
  LMW: [["LAXMIMACH", "2024-10-10"]],
  LTF: [["L&TFH", "2024-04-23"]],
  LTFOODS: [["DAAWAT", "2023-11-06"]],
  LTM: [["LTI", "2022-12-05"], ["LTIM", "2026-02-27"]],
  NAVA: [["NBVENTURES", "2022-07-29"]],
  PVRINOX: [["PVR", "2023-05-12"]],
  SAMMAANCAP: [["IBULHSGFIN", "2024-07-26"]],
  SHRIRAMFIN: [["SRTRANSFIN", "2022-12-20"]],
  SIGMAADV: [["MEGASOFT", "2026-02-09"]],
  SMLMAH: [["SMLISUZU", "2025-11-10"]],
  SWANCORP: [["SWANENERGY", "2025-09-04"]],
  TARIL: [["TRIL", "2024-08-26"]],
  TIPSMUSIC: [["TIPSINDLTD", "2024-09-30"]],
  TITAGARH: [["TWL", "2023-06-19"]],
  TMPV: [["TATAMOTORS", "2025-10-24"]],
  UFBL: [["BARBEQUE", "2025-10-13"]],
  UNITDSPR: [["MCDOWELL-N", "2024-06-07"]],
  WELSPUNLIV: [["WELSPUNIND", "2023-12-14"]],
};

/** The tickers and every old symbol their deals may be stored under. */
export const symbolsFor = (tickers: readonly string[]): string[] => tickers.flatMap((t) => [t, ...(OLD_SYMBOLS[t] ?? []).map(([old]) => old)]);

/** Stored rows under today's tickers: a row under an old symbol, from before it changed, moves to the new one; rows of anyone else are dropped. Keeps the order. */
export function underTickers<R extends { symbol: string; day: Date }>(rows: readonly R[], tickers: readonly string[]): R[] {
  const own = new Set(tickers);
  const from = new Map(tickers.flatMap((t) => (OLD_SYMBOLS[t] ?? []).map(([old, until]) => [old, { ticker: t, until: Date.parse(until) }] as const)));
  return rows.flatMap((r) => {
    const was = from.get(r.symbol);
    if (was && r.day.getTime() < was.until) return [{ ...r, symbol: was.ticker }];
    return own.has(r.symbol) ? [r] : [];
  });
}
