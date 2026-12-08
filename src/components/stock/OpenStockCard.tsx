"use client";

import { useState } from "react";
import type { SectorSupplier } from "@/lib/sector-content";
import { StockModalHost } from "./StockModalHost";
import { StockModalSkeleton } from "./StockModal";
import { fetchStock, fetchSupplier } from "./useStockData";

// Wraps a server-rendered card so a click anywhere on it (except its own links and
// buttons, e.g. the watchlist heart or "view in map") opens the stock pop-up directly —
// no detour through the 3D explorer. `ticker` is passed in so this client component
// never needs the (large) sector content module.
//
// The pop-up's supplier record (role, strengths, risks, figures) is fetched when the card is
// opened (/api/stock/[ticker]/supplier), so a page of ~500 cards doesn't carry 500 records in its
// HTML. `sector` + `supplierKey` name the exact record a sector page shows (each sector has its
// own role text, and an unlisted company has no ticker to look up); without them the company's
// home record is used. A page with one card may still pass `supplier` itself.
export function OpenStockCard({
  ticker,
  supplier: given,
  sector,
  supplierKey,
  listed = true,
  className = "",
  disabled = false,
  children,
}: {
  ticker: string;
  supplier?: SectorSupplier;
  sector?: string;
  supplierKey?: string;
  /** False for an unlisted company: no live figures to start fetching. */
  listed?: boolean;
  className?: string;
  /** Not a pop-up opener for now (a removed watchlist row): a plain box. The same element either
   * way, so the children don't remount when it switches back. */
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [supplier, setSupplier] = useState<SectorSupplier | null>(given ?? null);
  const load = () => {
    if (supplier) return;
    // The live figures start alongside the record (both de-duplicated; StockModalHost reuses them).
    if (listed) void fetchStock(ticker);
    void fetchSupplier(ticker, sector && supplierKey ? { sector, key: supplierKey } : undefined).then((s) => {
      if (s) setSupplier(s);
      else setOpen(false);
    });
  };
  const show = () => {
    load();
    setOpen(true);
  };
  const opener = disabled
    ? {}
    : ({
        role: "button",
        tabIndex: 0,
        "aria-haspopup": "dialog",
        // A head start on the record while the finger is still down.
        onPointerDown: (e: React.PointerEvent) => {
          if (!(e.target as HTMLElement).closest("a,button,input")) load();
        },
        onClick: (e: React.MouseEvent) => {
          if ((e.target as HTMLElement).closest("a,button,input")) return;
          show();
        },
        onKeyDown: (e: React.KeyboardEvent) => {
          if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) {
            e.preventDefault();
            show();
          }
        },
      } as const);
  const close = () => setOpen(false);
  return (
    <>
      <div {...opener} className={(disabled ? "" : "cursor-pointer ") + className}>
        {children}
      </div>
      {open && (supplier ? <StockModalHost ticker={ticker} supplier={supplier} onClose={close} /> : <StockModalSkeleton ticker={ticker} onClose={close} />)}
    </>
  );
}
