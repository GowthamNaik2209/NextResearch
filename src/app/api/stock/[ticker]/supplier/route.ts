import { NextResponse } from "next/server";
import { findSupplierByTicker, getSector, tickerForSupplier } from "@/lib/sector-content";
import { ensureFinancials } from "@/lib/financials/load";

// GET /api/stock/VOLTAS/supplier — the authored supplier record for a ticker, so a page can
// reopen the stock pop-up from just `?stock=VOLTAS` (see ReturnToStock) without shipping the
// whole sector content module to the browser. The record carries the company table's figures, which a
// refresh changes without a deploy, so the CDN keeps it no longer than the loader does (load.ts).
// ?sector=<slug>&key=<supplier key>: that sector's own record of the company (its role there), as
// a sector page's card shows it; an unlisted company is found this way only (it has no ticker).
// ?sector=<slug> alone (a `?stock=` link opened on that sector's page): the sector's record of the
// ticker when the company is in it, else its home record.
export async function GET(req: Request, { params }: { params: Promise<{ ticker: string }> }) {
  await ensureFinancials();
  const { ticker } = await params;
  const q = new URL(req.url).searchParams;
  const sector = q.get("sector");
  const key = q.get("key");
  let supplier = null;
  if (sector && key) {
    const s = getSector(sector);
    const sup = s && Object.hasOwn(s.suppliers, key) ? s.suppliers[key] : null;
    // The ticker must be the record's own, so the URL can't pair one company's name with another's figures.
    if (sup && tickerForSupplier(sup) === ticker) supplier = sup;
  } else {
    const s = sector ? getSector(sector) : null;
    const here = s ? Object.values(s.suppliers).find((sup) => tickerForSupplier(sup) === ticker) : null;
    supplier = here ?? findSupplierByTicker(ticker);
  }
  if (!supplier) return NextResponse.json({ error: "unknown ticker" }, { status: 404 });
  return NextResponse.json(
    { supplier },
    { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=900" } }
  );
}
