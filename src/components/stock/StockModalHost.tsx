"use client";

import type { SectorSupplier } from "@/lib/sector-content";
import type { StockTab } from "./types";
import { StockModal, type StockNav } from "./StockModal";
import { useStockData } from "./useStockData";

// Self-contained pop-up for places outside the 3D explorer (watchlist, company lists):
// fetches the live data itself, then renders the same pop-up the explorer uses.
export function StockModalHost({
  ticker,
  supplier,
  initialTab = "summary",
  onClose,
  nav,
}: {
  ticker: string;
  supplier: SectorSupplier;
  initialTab?: StockTab;
  onClose: () => void;
  /** Its place in the list it was opened from, with the way to the next company (OpenStockCard). */
  nav?: StockNav;
}) {
  const { data, loading } = useStockData(ticker, supplier.listed);
  return <StockModal ticker={ticker} supplier={supplier} api={data} apiLoading={loading} initialTab={initialTab} onClose={onClose} nav={nav} />;
}
