// The explorer's Bottlenecks view: the industry's bottlenecks as one list, and for a picked one,
// which steps to mark on the model. Pure (no React, no three.js), so a test reads the same rows.
//
// What the content records: each step (zone) carries `bottlenecks`, a list of plain sentences
// (SectorZone in src/lib/sector-content/core.ts). That is all: a bottleneck is tied to the step it
// is written under, with no record of which other steps it helps or hurts. So a picked bottleneck
// marks the steps it is recorded under ("here") and leaves every other step as "none". Nothing
// here guesses a direction for a step the content does not name.
import type { SectorZone } from "@/lib/sector-content/core";

type Zone = Pick<SectorZone, "id" | "label" | "color" | "bottlenecks">;

export type Bottleneck = {
  /** Stable within one sector: the first step that records it, and its place in that step's list. */
  id: string;
  text: string;
  /** Every step that records this exact sentence, in model order. */
  zoneIds: string[];
};

/** How a step stands against the picked bottleneck. */
export type BottleneckMark = "here" | "none";

export type BottleneckGroups = Record<BottleneckMark, { id: string; label: string; color: string }[]>;

/** The key and the group headings, in the order they show. */
export const BOTTLENECK_MARKS: { mark: BottleneckMark; label: string; key: string }[] = [
  { mark: "here", label: "Bottleneck sits here", key: "Red: the step this bottleneck is recorded under." },
  { mark: "none", label: "No effect recorded", key: "Grey: steps with no effect recorded." },
];

/** Every bottleneck of the sector, each sentence once, in model order. */
export function listBottlenecks(zones: Zone[]): Bottleneck[] {
  const byText = new Map<string, Bottleneck>();
  for (const z of zones) {
    (z.bottlenecks ?? []).forEach((raw, i) => {
      const text = raw.trim();
      if (!text) return;
      const have = byText.get(text);
      if (!have) byText.set(text, { id: `${z.id}:${i}`, text, zoneIds: [z.id] });
      else if (!have.zoneIds.includes(z.id)) have.zoneIds.push(z.id);
    });
  }
  return [...byText.values()];
}

/** The mark for each step of the sector under one bottleneck. */
export function bottleneckMarks(zones: Zone[], b: Bottleneck): Record<string, BottleneckMark> {
  return Object.fromEntries(zones.map((z) => [z.id, b.zoneIds.includes(z.id) ? "here" : "none"]));
}

/** The sector's steps under one bottleneck, grouped by mark, in model order. */
export function bottleneckGroups(zones: Zone[], b: Bottleneck): BottleneckGroups {
  const marks = bottleneckMarks(zones, b);
  const out: BottleneckGroups = { here: [], none: [] };
  for (const z of zones) out[marks[z.id]].push({ id: z.id, label: z.label, color: z.color });
  return out;
}
