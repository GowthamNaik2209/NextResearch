"use client"; // Error boundaries must be Client Components

// The page shown when the site's own frame (the root layout) fails, where error.tsx cannot help. It
// draws its own document without the site's stylesheet, so the few styles it needs are written here.
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff", color: "#14201b", fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif" }}>
        <main style={{ maxWidth: "32rem", padding: "2rem 1.25rem" }}>
          <h1 style={{ margin: 0, fontFamily: "Georgia, 'Times New Roman', serif", fontSize: "2rem", lineHeight: 1.15 }}>This page did not load</h1>
          <p style={{ margin: "1rem 0 0", fontSize: "1rem", lineHeight: 1.55 }}>Something went wrong on our side. Your watchlist and baskets are not affected. Try again, or go back to the home page.</p>
          {error.digest ? <p style={{ margin: "0.75rem 0 0", fontSize: "0.8125rem", opacity: 0.7 }}>Reference: {error.digest}</p> : null}
          <p style={{ margin: "1.5rem 0 0", display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
            <button type="button" onClick={() => retry()} style={{ minHeight: "40px", padding: "0 1rem", border: "1px solid #14201b", borderRadius: "2px", background: "#14201b", color: "#ffffff", font: "inherit", fontWeight: 600, cursor: "pointer" }}>
              Try again
            </button>
            {/* A plain link: the app's router may be what failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ color: "#14201b", fontWeight: 600, textUnderlineOffset: "4px" }}>
              Home page
            </a>
          </p>
        </main>
      </body>
    </html>
  );
}
