import type { IpoDeck } from "@/lib/ipo-content";
import type { IpoStage } from "@/lib/ipo-content/types";

// The IPO status tag, shared by the cards and the deck's slides. Kept apart from IpoSlides so the
// card grids don't pull the slide code into the page bundle. A small squared tag: filled while bidding
// is open, outlined in the accent when dated, plain for the rest.
export const STAGE_TEXT: Record<IpoStage, string> = {
  open: "border border-accent bg-accent text-bg",
  upcoming: "border border-accent text-accent",
  approved: "border border-line text-ink",
  filed: "border border-line text-ink-soft",
  listed: "border border-line bg-panel text-ink-soft",
};

export function StageChip({ deck, className = "" }: { deck: Pick<IpoDeck, "status">; className?: string }) {
  return (
    <span className={"inline-flex items-center rounded-sm px-1.5 py-px text-[13px] leading-snug font-medium " + STAGE_TEXT[deck.status.stage] + " " + className}>
      {deck.status.label}
    </span>
  );
}
