import { listSectors } from "@/lib/sector-content";
import type { SheetIndustry } from "@/components/IndustrySheet";

/**
 * What the phone industry sheet (components/IndustrySheet.tsx) shows for each live industry and
 * policy: its name and its supply-chain systems (in authored order). A light list (no figures, no geometry), so it can ride along with a cached page.
 */
export function sheetIndustries(): SheetIndustry[] {
  return listSectors()
    .filter((s) => !s.muted && (s.category ?? "sector") !== "index")
    .map((s) => ({
      slug: s.slug,
      name: s.name,
      word: s.category === "policy" ? ("policy" as const) : ("industry" as const),
      zones: s.zones.map((z) => ({ id: z.id, label: z.label })),
    }));
}
