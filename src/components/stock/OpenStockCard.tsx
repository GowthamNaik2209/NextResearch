"use client";

import { useRef, useState } from "react";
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
//
// Previous / next: the pop-up steps through the cards of the list this one sits in, in the page's
// own order, without closing. The list is read from the page when the card is opened (the cards
// beside this one, or the cards of the rows beside its row), so no list is sent with the page.

type Target = { ticker: string; sector?: string; key?: string; listed: boolean };

const CARD = "[data-stock-card]";
const targetOf = (el: HTMLElement): Target => ({
  ticker: el.dataset.stockCard ?? "",
  sector: el.dataset.stockSector || undefined,
  key: el.dataset.stockKey || undefined,
  listed: el.dataset.stockListed !== "0",
});
const fromOf = (t: Target) => (t.sector && t.key ? { sector: t.sector, key: t.key } : undefined);

/** The cards of the list `el` is in: its siblings, or (one card per row) the cards of its row's siblings. */
function listOf(el: HTMLElement | null): HTMLElement[] {
  const parent = el?.parentElement;
  if (!el || !parent) return [];
  const beside = [...parent.querySelectorAll<HTMLElement>(`:scope > ${CARD}`)];
  if (beside.length > 1) return beside;
  const rows = parent.parentElement ? [...parent.parentElement.querySelectorAll<HTMLElement>(`:scope > * > ${CARD}`)] : [];
  return rows.length > 1 && rows.includes(el) ? rows : [el];
}

export function OpenStockCard({
  ticker,
  supplier: given,
  sector,
  supplierKey,
  listed = true,
  className = "",
  disabled = false,
  button = false,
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
  /** A plain button that opens the pop-up (a label, nothing to click inside it), not a card. */
  button?: boolean;
  children: React.ReactNode;
}) {
  const self = useRef<HTMLDivElement>(null);
  const selfButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [supplier, setSupplier] = useState<SectorSupplier | null>(given ?? null);
  // The cards of this one's list, read when it opens, and the company the pop-up has stepped to
  // (null: this card's own). `busy`: the next company's record is on its way.
  const [list, setList] = useState<HTMLElement[]>([]);
  const [own, setOwn] = useState<HTMLElement | null>(null);
  const [moved, setMoved] = useState<{ el: HTMLElement; target: Target; supplier: SectorSupplier } | null>(null);
  const [busy, setBusy] = useState(false);
  // The card last stepped to: only its record lands, whatever order the answers come in.
  const wanted = useRef<HTMLElement | null>(null);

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
    setMoved(null);
    setBusy(false);
    wanted.current = null;
    const el = button ? selfButton.current : self.current;
    setOwn(el);
    setList(listOf(el));
    setOpen(true);
  };
  const opener = disabled
    ? {}
    : ({
        role: "button",
        tabIndex: 0,
        "aria-haspopup": "dialog",
        "data-stock-card": ticker,
        "data-stock-sector": sector,
        "data-stock-key": supplierKey,
        "data-stock-listed": listed ? "1" : "0",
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

  const at = moved?.el ?? own;
  const index = at ? list.indexOf(at) : -1;
  // The pop-up keeps showing the company it is on until the next one's record arrives, then swaps.
  const go = (to: HTMLElement) => {
    const target = targetOf(to);
    wanted.current = to;
    if (to === own && supplier) {
      setMoved(null);
      setBusy(false);
      return;
    }
    setBusy(true);
    if (target.listed) void fetchStock(target.ticker);
    void fetchSupplier(target.ticker, fromOf(target)).then((s) => {
      if (wanted.current !== to) return;
      setBusy(false);
      // A record that never came leaves the pop-up where it is.
      if (s) setMoved({ el: to, target, supplier: s });
    });
  };
  const prev = index > 0 ? list[index - 1] : undefined;
  const next = index >= 0 ? list[index + 1] : undefined;
  const close = () => {
    setOpen(false);
    const el = moved?.el;
    // The pop-up hands focus back to this card; when it stepped to another, that one takes it.
    if (el?.isConnected) window.setTimeout(() => el.focus(), 0);
  };
  const shown = moved ? { ticker: moved.target.ticker, supplier: moved.supplier, sector: moved.target.sector } : supplier ? { ticker, supplier, sector } : null;
  return (
    <>
      {button ? (
        <button ref={selfButton} type="button" aria-haspopup="dialog" disabled={disabled} onPointerDown={load} onClick={show} className={className}>
          {children}
        </button>
      ) : (
        <div ref={self} {...opener} className={(disabled ? "" : "cursor-pointer ") + className}>
          {children}
        </div>
      )}
      {open &&
        (shown ? (
          <StockModalHost
            ticker={shown.ticker}
            supplier={shown.supplier}
            onClose={close}
            nav={index >= 0 && list.length > 1 ? { sector: shown.sector, index: index + 1, total: list.length, onPrev: prev && (() => go(prev)), onNext: next && (() => go(next)), busy } : shown.sector ? { sector: shown.sector, index: 1, total: 1 } : undefined}
          />
        ) : (
          <StockModalSkeleton ticker={ticker} onClose={close} />
        ))}
    </>
  );
}
