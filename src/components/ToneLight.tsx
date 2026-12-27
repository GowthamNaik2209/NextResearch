import type { Tone } from "@/lib/news-tone";

export const TONE_LABEL: Record<Tone, string> = { pos: "Positive", neg: "Negative", neu: "Neutral" };

// Green good, red bad, grey routine or mixed: the gain and loss colours, used here for nothing else.
export const TONE_FILL: Record<Tone, string> = { pos: "bg-pos", neg: "bg-danger", neu: "bg-ink-soft" };
const TONE_TEXT: Record<Tone, string> = { pos: "text-pos", neg: "text-danger", neu: "text-ink-soft" };

/** A small square marking a headline (or a deal) good, neutral or bad for the company. */
export function ToneLight({ tone, reason, small = false, className = "" }: { tone: Tone; reason?: string; /** Smaller, for table rows. */ small?: boolean; className?: string }) {
  const label = reason ? `${TONE_LABEL[tone]}: ${reason}` : TONE_LABEL[tone];
  return <span role="img" aria-label={label} title={label} className={"inline-block flex-none " + (small ? "h-2 w-2 " : "h-2.5 w-2.5 ") + TONE_FILL[tone] + " " + className} />;
}

/** The square with its word beside it ("Positive"), for a headline's row. */
export function ToneTag({ tone, reason, className = "" }: { tone: Tone; reason?: string; className?: string }) {
  return (
    <span title={reason ? `${TONE_LABEL[tone]}: ${reason}` : undefined} className={"inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold " + TONE_TEXT[tone] + " " + className}>
      <span aria-hidden="true" className={"h-2.5 w-2.5 flex-none " + TONE_FILL[tone]} />
      {TONE_LABEL[tone]}
    </span>
  );
}
