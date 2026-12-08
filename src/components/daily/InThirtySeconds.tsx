import { Kicker, Txt } from "./ui";

/** The "In 30 seconds" box: up to five lines built from the sections below. */
export function InThirtySeconds({ lines }: { lines: string[] }) {
  if (!lines.length) return null;
  return (
    <div className="mt-5 mb-1 rounded-xl border border-line bg-panel px-4 py-4 sm:px-5">
      <Kicker>In 30 seconds</Kicker>
      <ol className="m-0 list-decimal pl-5">
        {lines.map((l, i) => (
          <li key={i} className="py-0.5 [overflow-wrap:anywhere]">
            <Txt>{/[.!?]$/.test(l) ? l : `${l}.`}</Txt>
          </li>
        ))}
      </ol>
    </div>
  );
}
