import Link from "next/link";

export type WatchlistFeed = "news" | "filings";

// News or corporate filings for the saved stocks. Links (?feed=filings), so the choice can be linked,
// survives a reload and works without JavaScript.
export function FeedToggle({ feed }: { feed: WatchlistFeed }) {
  const views: { feed: WatchlistFeed; label: string; href: string }[] = [
    { feed: "news", label: "News", href: "/watchlist" },
    { feed: "filings", label: "Filings", href: "/watchlist?feed=filings" },
  ];
  return (
    <nav aria-label="Stock updates view" className="-my-1 inline-flex flex-none gap-4">
      {views.map((v) => {
        const on = v.feed === feed;
        return (
          <Link
            key={v.feed}
            href={v.href}
            scroll={false}
            aria-current={on ? "page" : undefined}
            className="tab min-h-9"
          >
            {v.label}
          </Link>
        );
      })}
    </nav>
  );
}
