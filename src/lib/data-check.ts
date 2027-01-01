// Cached pages are rebuilt when the data changes, not on a short clock (src/lib/backstop.ts). The jobs
// that write figures say so themselves; this finds everything that can't: a figure corrected by hand
// (scripts/refresh-financials.ts and the like), the nightly IPO facts (scripts/ipo-live-set.ts), a
// refresh that published from inside a page's own render. It compares what the site is showing with
// what the database holds and expires only what differs. Run by src/app/api/data/check.
import { FINANCIALS_TAG } from "@/lib/financials/auto";
import { IPO_LIVE_TAG } from "@/lib/ipo-content/live-load";

type Side = { /** The mark of what the site is showing. */ shown: () => Promise<string>; /** The mark of what the database holds now. */ stored: () => Promise<string> };
type Outcome = "same" | "expired" | "unread";

export async function checkData(d: { figures: Side; ipos: Side; expire: (tag: string) => void }): Promise<{ figures: Outcome; ipos: Outcome }> {
  const check = async (name: string, s: Side, tag: string): Promise<Outcome> => {
    try {
      // What is shown first: read after the database, a change in between would look already shown.
      const shown = await s.shown();
      if (shown === (await s.stored())) return "same";
      d.expire(tag);
      return "expired";
    } catch (e) {
      console.error(`data check: ${name} couldn't be compared`, e);
      return "unread";
    }
  };
  const [figures, ipos] = await Promise.all([check("figures", d.figures, FINANCIALS_TAG), check("IPO facts", d.ipos, IPO_LIVE_TAG)]);
  return { figures, ipos };
}
