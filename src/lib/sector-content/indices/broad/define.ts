// Shared builder of the broad-market index pages (Nifty 500, Midcap 150, Smallcap 250): same
// untyped authored shape as indices/nifty50.ts (see SectorDef in ../../index.ts). One zone per NSE
// industry present in the index, one supplier per constituent, drawn as a heatmap (no 3D model).
// `h` hands over products.ts's shared helpers: co() (a company's figures by ticker) and ASOF.
import type { SectorDef } from "../../core";
import { BROAD_DOMAINS, INDUSTRIES } from "./industries";
import type { BroadIndexSlug, ConstituentRecord } from "./keys";
import { NOT_YET_COVERED } from "./new-companies";
import { ONE_OFF_NOTES } from "./one-off-notes";

/** The index slug list, once. */
export const BROAD_INDICES: BroadIndexSlug[] = ["nifty500", "niftymidcap150", "niftysmallcap250"];

export type BroadIndexSpec = {
  slug: BroadIndexSlug;
  icon: string;
  name: string;
  headerTitle: string;
  tagline: string;
  headerSub: (n: { stocks: number; industries: number }) => string;
  whyNow: string[];
  thesisSummary: string[];
  featuredSignals: string[];
  constituents: ConstituentRecord[];
  zoneOverrides?: Partial<Record<string, Partial<(typeof INDUSTRIES)[string]>>>;
};

export function defineBroadIndex(h: { co: (symbol: string, note?: string | null) => unknown; ASOF: string }, spec: BroadIndexSpec): SectorDef {
  const { co, ASOF } = h;
  const op = (key: string) => ({ key, exposureType: "operator", exposureStrength: "high" });

  // A constituent still in NOT_YET_COVERED has no company figures yet, so it gets no tile (no supplier, no co() call, no zone link).
  const shown = spec.constituents.filter((c) => !(c.symbol in NOT_YET_COVERED));

  // Group the constituents by industry; larger industries first, then by name.
  const byIndustry = new Map<string, ConstituentRecord[]>();
  for (const c of shown) {
    if (!INDUSTRIES[c.industry]) throw new Error(`${spec.slug}: unknown industry "${c.industry}" (${c.symbol})`);
    byIndustry.set(c.industry, [...(byIndustry.get(c.industry) ?? []), c]);
  }
  const industries = [...byIndustry.keys()].sort((a, b) => byIndustry.get(b)!.length - byIndustry.get(a)!.length || a.localeCompare(b));

  // Related industries link only to zones this page has (an index may hold no media or no conglomerate).
  const present = new Set(industries.map((name) => INDUSTRIES[name].id));
  const suppliers: Record<string, unknown> = {};
  const zones = industries.map((name, i) => {
    const copy = { ...INDUSTRIES[name], ...(spec.zoneOverrides?.[INDUSTRIES[name].id] ?? {}) };
    const members = byIndustry.get(name)!;
    for (const c of members) {
      suppliers[c.key] = {
        name: c.name, listed: true,
        role: c.role || `Listed company in the ${name} industry.`,
        strengths: c.strengths, risks: c.risks,
        ...(c.aka ? { aka: c.aka } : {}),
        dataStatus: "demo", sourceDate: ASOF, f: co(c.symbol, ONE_OFF_NOTES[c.symbol]),
      };
    }
    return {
      id: copy.id, color: copy.color, label: name, layer: 0, pos: [0, 0, 0], side: "left",
      desc: copy.desc, domainId: copy.domainId, displayOrder: i + 1, dataStatus: "demo",
      roleInSystem: copy.roleInSystem, whyItMatters: copy.whyItMatters,
      valuePoolDescription: copy.valuePoolDescription, bottlenecks: copy.bottlenecks,
      keyDrivers: copy.keyDrivers, keyRisks: copy.keyRisks, investorMetrics: copy.investorMetrics,
      relatedComponents: copy.relatedComponents.filter((id) => present.has(id)),
      suppliers: members.map((c) => op(c.key)),
    };
  });

  // Authored in the loose shape products.ts uses (positions, supplier figures from co()); hence the cast.
  return {
    id: spec.slug, icon: spec.icon, name: spec.name,
    tagline: spec.tagline,
    category: "index",
    stage: "heatmap",
    headerTitle: spec.headerTitle,
    headerSub: spec.headerSub({ stocks: shown.length, industries: industries.length }),
    whyNow: spec.whyNow,
    thesisSummary: spec.thesisSummary,
    dataStatus: "demo",
    featuredSignals: spec.featuredSignals,
    layerNames: [spec.name],
    shellMaxOpacity: 1, exoBaseOpacity: 1,
    defaultView: "overview",
    views: [{ id: "overview", label: "Overview", pos: [0, 0, 10], target: [0, 0, 0] }],
    domains: BROAD_DOMAINS,
    zones,
    suppliers,
    build: function () { return {}; },
  } as unknown as SectorDef;
}
