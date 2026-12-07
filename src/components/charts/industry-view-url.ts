// The industry page's full-screen views (?view=heatmap|pools|pro&sector=<slug>): shared by the page's
// buttons (IndustryHeatmap.tsx) and the views themselves (IndustryFullView.tsx, loaded on opening).
export type ViewId = "heatmap" | "pools" | "pro";

/** The page URL with the view's params set (or, with `view` null, taken off). A layer (Pro tables of one
 *  layer, opened from the 3D map or the Industry pools) is set only when given: a new view, another
 *  industry or closing drops it. */
export function viewUrl(view: ViewId | null, sector?: string, layer?: string) {
  const p = new URLSearchParams(window.location.search);
  p.delete("layer");
  if (view) {
    p.set("view", view);
    p.set("sector", sector!);
    if (layer) p.set("layer", layer);
  } else {
    p.delete("view");
    p.delete("sector");
    p.delete("pick");
    p.delete("from");
  }
  const qs = p.toString();
  return window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash;
}
