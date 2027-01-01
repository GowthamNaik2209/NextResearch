"use client";

import { useState } from "react";

/** Saved strategies as someone on the Free plan sees them: kept for when they have Pro again, and still theirs to delete. */
export function KeptStrategies({ initial }: { initial: { id: string; name: string }[] }) {
  const [kept, setKept] = useState(initial);
  const [asking, setAsking] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const remove = async (id: string) => {
    setError(false);
    const res = await fetch(`/api/signals/saved?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => null);
    setAsking(null);
    if (res?.ok) setKept((list) => list.filter((s) => s.id !== id));
    else setError(true);
  };
  if (!kept.length) return null;
  return (
    <section aria-labelledby="kept-h" className="mt-4 w-full max-w-xl">
      <h2 id="kept-h" className="font-semibold text-ink">
        Your saved strategies
      </h2>
      <p className="text-ink-soft">We keep these for you. They open here again with Pro, and no alert emails go out until then.</p>
      <ul className="mt-3 border-t border-line">
        {kept.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-3 border-b border-line py-2">
            <span className="min-w-0 truncate text-ink">{s.name}</span>
            {asking === s.id ? (
              <span className="flex flex-none gap-2">
                <button type="button" onClick={() => void remove(s.id)} className="btn btn-sm">
                  Delete for good
                </button>
                <button type="button" onClick={() => setAsking(null)} className="btn btn-sm">
                  Keep
                </button>
              </span>
            ) : (
              <button type="button" onClick={() => setAsking(s.id)} aria-label={`Delete saved strategy for ${s.name}`} className="btn btn-sm flex-none">
                Delete
              </button>
            )}
          </li>
        ))}
      </ul>
      {error && (
        <p role="status" className="mt-2 text-ink">
          Couldn&rsquo;t delete right now. Try again shortly.
        </p>
      )}
    </section>
  );
}
