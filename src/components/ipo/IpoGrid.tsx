"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CardRow } from "@/components/research/CardRow";
import type { IpoDeck } from "@/lib/ipo-content";
import Link from "next/link";
import type { IpoCard as IpoCardData, IpoCardStock } from "@/lib/analysis-props";
import { croreShort, inr, signedPct } from "@/lib/format";
import { LazyIpoDeck, dropDeepLinkParam, intentProps, prefetchIpo, useForwardReopen } from "@/components/research/LazyDecks";
import { StageChip } from "./StageChip";
import { fmtCr } from "./headlines";

// Grid of upcoming-IPO cards (landing page's IPOs tab, the reading list, /ipos). A click opens
// the IPO's deck as a pop-up (loaded then, see LazyDecks); `?ipo=<slug>` opens one directly
// (its deck comes with the page as `initialDeck`) and stays in sync while open.
export function IpoGrid({ ipos, initial, initialDeck, slider = false, show }: {
  ipos: IpoCardData[];
  initial?: string;
  initialDeck?: IpoDeck;
  /** One sideways row (the home page): upcoming issues first, then recently closed; each card's stage chip says which. */
  slider?: boolean;
  /** Only the open issues (bidding still to come or under way) or only the closed ones (the Analysis
   *  block's Open / Closed switch); both groups when unset. Decks still open from the full list. */
  show?: "open" | "closed";
}) {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const open = ipos.find((d) => d.slug === openSlug) ?? null;

  // Opened after mount: the pop-up portals into document.body, which does not exist on the server.
  // Applied once, so a re-render with a new `ipos` array cannot reopen a deck the reader closed.
  const appliedInitial = useRef(false);
  useEffect(() => {
    if (appliedInitial.current || !initial) return;
    appliedInitial.current = true;
    if (!ipos.some((d) => d.slug === initial)) return;
    dropDeepLinkParam("ipo");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL on mount
    setOpenSlug(initial);
  }, [ipos, initial]);


  // Stable, so the deck's Esc/Back handlers don't re-subscribe on every render.
  const closeDeck = useCallback(() => setOpenSlug(null), []);
  // Browser Forward onto a deck's entry reopens it on that entry (adopt).
  const [adopt, setAdopt] = useState(false);
  const openFromCard = (slug: string) => {
    setAdopt(false);
    setOpenSlug(slug);
  };
  useForwardReopen(
    "ipo",
    openSlug,
    (slug) => ipos.some((d) => d.slug === slug),
    (slug) => {
      setAdopt(true);
      setOpenSlug(slug);
    }
  );

  // Issues whose bidding is over (awaiting listing, or listed) sit in their own group below the
  // pipeline for a few weeks; a listed one shows its stock figures and where it sits on the platform.
  const groups = [
    { id: "upcoming", label: "Upcoming", items: ipos.filter((d) => !d.closed) },
    { id: "closed", label: "Recently closed", items: ipos.filter((d) => d.closed).sort((a, b) => (b.closedAt ?? 0) - (a.closedAt ?? 0)) },
  ].filter((g) => g.items.length && (!show || g.id === (show === "open" ? "upcoming" : "closed")));
  const empty = show && !groups.length && (
    <p className="text-sm text-ink-soft">{show === "open" ? "No IPO is open or coming up right now." : "No IPO has closed recently."}</p>
  );

  const deck = open && <LazyIpoDeck key={open.slug} slug={open.slug} initialDeck={initialDeck} onClose={closeDeck} urlParam="ipo" adoptHistoryEntry={adopt} />;
  if (slider)
    return (
      <>
        {empty}
        <CardRow slider label="IPOs" grid="">
          {groups.flatMap((g) => g.items).map((d) => (
            <IpoCard key={d.slug} deck={d} onOpen={() => openFromCard(d.slug)} compact />
          ))}
        </CardRow>
        {deck}
      </>
    );
  return (
    <div className="flex flex-col gap-8">
      {empty}
      {groups.map((g) => (
        <section key={g.id} aria-label={g.label}>
          {groups.length > 1 && <h3 className="mb-4 font-display text-2xl font-semibold tracking-tight text-ink">{g.label}</h3>}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((d) => (
              <IpoCard key={d.slug} deck={d} onOpen={() => openFromCard(d.slug)} />
            ))}
          </div>
        </section>
      ))}
      {deck}
    </div>
  );
}

// compact (the home page's sideways rows): every card the same height, since a row stretches each card
// to its tallest. One-line label and name, a three-line tagline with its room kept, equal figure
// boxes, and no stock links (they stay on the IPOs page; the card still opens the deck).
function IpoCard({ deck, onOpen, compact = false }: { deck: IpoCardData; onOpen: () => void; compact?: boolean }) {
  // Compact figures from the numeric fields; the authored strings (with their caveats) are for the deck.
  const i = deck.issue;
  const size = i.totalCr != null ? fmtCr(i.totalCr) : i.freshCr ? `${fmtCr(i.freshCr)} +\u00a0OFS` : i.ofsCr ? `${fmtCr(i.ofsCr)} OFS` : "OFS only";
  const s = deck.stock;
  const stats: [string, ReactNode, ReactNode?][] = s
    ? [
        [
          "Share price",
          s.price != null ? `₹${inr(s.price)}` : "—",
          s.vsIssuePct != null ? (
            <span className={s.vsIssuePct > 0 ? "text-pos" : s.vsIssuePct < 0 ? "text-danger" : "text-ink-soft"}>
              {signedPct(s.vsIssuePct)} vs {s.vsBasis === "band-top" ? "band top" : "issue"}
            </span>
          ) : undefined,
        ],
        ["Market cap", croreShort(s.mcapCr), s.pe != null ? `P/E ${s.pe.toFixed(1)}x` : s.lossMaking ? "P/E n/m (loss)" : "P/E —"],
      ]
    : [
        // In the slider "+ OFS" goes on the line under the figure, so a narrow card doesn't wrap it.
        compact && i.totalCr == null && i.freshCr ? ["Issue size", fmtCr(i.freshCr), "+\u00a0OFS"] : ["Issue size", size],
        ["Valuation", i.valuationCr != null ? fmtCr(i.valuationCr) : "Not yet set"],
      ];
  return (
    <article className="flex min-w-0 flex-col border border-t-2 border-line border-t-ink bg-bg">
    <button
      type="button"
      onClick={onOpen}
      {...intentProps(() => prefetchIpo(deck.slug))}
      aria-haspopup="dialog"
      className="group flex flex-1 flex-col gap-2.5 px-5 pt-4 pb-4 text-left"
    >
      <span className={"eyebrow min-w-0" + (compact ? " truncate" : " block")}>{deck.sectorLabel}</span>
      <span className={"block font-display text-[22px] leading-tight font-semibold text-ink underline-offset-4 group-hover:underline" + (compact ? " truncate" : "")}>{deck.name}</span>
      <span className={"text-[15px] leading-normal text-ink-soft " + (compact ? "line-clamp-3 min-h-[3lh]" : "block")}>{deck.tagline}</span>
      <StageChip deck={deck} className="self-start" />
      <span className="mt-auto grid grid-cols-2 gap-3 border-t border-line pt-3">
        {stats.map(([k, v, sub]) => (
          <span key={k} className="min-w-0">
            <span className="block text-[13px] leading-snug text-ink-soft">{k}</span>
            <span className="num mt-0.5 line-clamp-2 text-base leading-snug font-semibold text-ink">{v}</span>
            {(sub || compact) && <span className="num block text-[13px] leading-snug text-ink-soft">{sub ?? "\u00a0"}</span>}
          </span>
        ))}
      </span>
      <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[13px]">
        <span className="text-ink-soft">10 slides · prospectus summary</span>
        <span className="font-semibold text-ink underline underline-offset-4 group-hover:text-accent">Read IPO deck</span>
      </span>
    </button>
    {s && !compact && <StockLinks stock={s} />}
    </article>
  );
}

// A listed issue as a stock: the industries it sits in (each opens its map at the company) and its
// company page. Figures above are the company table's, as of its snapshot date.
function StockLinks({ stock }: { stock: IpoCardStock }) {
  return (
    <div className="flex flex-col gap-2 border-t border-line px-5 py-3 text-[13px]">
      {stock.industries.length > 0 && (
        <div>
          <p className="text-ink-soft">On the platform</p>
          <ul className="mt-0.5 flex flex-col">
            {stock.industries.map((x) => (
              <li key={x.slug} className="min-w-0">
                <Link href={x.href} title={`${x.name}: ${x.zone}`} className="tap-y inline-flex max-w-full min-w-0 py-0.5 font-medium text-ink hover:text-accent">
                  <span className="min-w-0 truncate underline underline-offset-4">
                    {x.name} <span className="font-normal text-ink-soft">· {x.zone}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="num text-ink-soft">
          {stock.ticker}
          {stock.asOf ? ` · as of ${stock.asOf}` : ""}
        </span>
        {stock.companySlug && (
          <Link href={`/company/${stock.companySlug}`} className="tap-y inline-flex items-center py-1 font-semibold text-ink underline underline-offset-4 hover:text-accent">
            Company page
          </Link>
        )}
      </div>
    </div>
  );
}
