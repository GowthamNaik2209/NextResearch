import { Txt } from "./ui";

/** The "In 30 seconds" box: up to five lines built from the sections below, on the soft grey of a band. */
export function InThirtySeconds({ lines }: { lines: string[] }) {
  if (!lines.length) return null;
  return (
    <div className="bg-panel px-5 pb-5 pt-4">
      <h2 className="font-display text-sec font-semibold tracking-tight">In 30 seconds</h2>
      <ol className="m-0 mt-2 flex list-decimal flex-col gap-1.5 pl-5">
        {lines.map((l, i) => (
          <li key={i} className="[overflow-wrap:anywhere]">
            <Txt>{/[.!?]$/.test(l) ? l : `${l}.`}</Txt>
          </li>
        ))}
      </ol>
    </div>
  );
}
