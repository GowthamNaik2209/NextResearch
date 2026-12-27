import type { SupplierFinancials } from "@/lib/sector-content";
import { InfoTip } from "@/components/InfoTip";
import { lenderRows, type BlockRow } from "./kind-blocks";
import { SectionHead } from "./parts";

// A lender's own figures under the usual Key stats in the stock pop-up and on the company page
// (the rows come from kind-blocks.ts). One i button for the whole block.

export const LENDER_NOTE =
  "How a bank or a lending company (NBFC) is read beyond the key figures above (P/B and ROE): its return on assets, bad loans as a share of its loans (gross and net NPA), its financing profit as a share of its revenue (Screener's “financing margin”: revenue less interest paid and expenses, over revenue; it is not net interest margin, which is measured on loans and runs far lower) and how fast its balance sheet grew, and a bank's deposits. The lending figures are from the company's standalone accounts on Screener.in, with the quarter or year each is for.";

/** The block's frame: a heading with one i button, the rows as a ruled list, and a footnote. */
export function BlockCard({
  title,
  info,
  rows,
  compact,
  children,
  className = "",
  as = "h3",
}: {
  title: string;
  info: string;
  rows: BlockRow[];
  /** The explorer's side panel (~400px at any viewport): a smaller heading. */
  compact?: boolean;
  children?: React.ReactNode;
  className?: string;
  as?: "h2" | "h3";
}) {
  return (
    <section className={"flex flex-col gap-3 " + className}>
      <SectionHead as={as} small={compact} info={<InfoTip label={`About ${title.toLowerCase()}`}>{info}</InfoTip>}>
        {title}
      </SectionHead>
      {rows.length > 0 && (
        <dl className="border-t-2 border-ink text-[15px]">
          {rows.map((r) => (
            <div key={r.label} className="flex min-w-0 items-baseline justify-between gap-4 border-b border-line py-2.5">
              <dt className="min-w-0 text-ink">{r.label}</dt>
              <dd className="flex min-w-0 flex-wrap items-baseline justify-end gap-x-2 text-right">
                <span className={"num font-semibold " + (r.value === "—" ? "text-ink-soft" : "text-ink")}>{r.value}</span>
                {r.period &&
                  (r.source ? (
                    <a href={r.source} target="_blank" rel="noopener noreferrer" className="tap-y text-[13px] text-ink underline underline-offset-2 hover:text-accent" title="Source: the company's public disclosure">
                      {r.period}&nbsp;&#8599;
                    </a>
                  ) : (
                    <span className="text-[13px] text-ink-soft">{r.period}</span>
                  ))}
                {r.note && <span className="text-[13px] text-ink-soft">{r.note}</span>}
                {r.stale && (
                  <span className="rounded-sm border border-line px-1.5 text-[13px] text-ink-soft" title="From a quarter more than 200 days back">
                    older figure
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {children}
    </section>
  );
}

export function LenderBlock({ f, compact, className, as }: { f: SupplierFinancials; compact?: boolean; className?: string; as?: "h2" | "h3" }) {
  const { rows, missing, footnote } = lenderRows(f);
  return (
    <BlockCard title="Lending figures" info={LENDER_NOTE} rows={rows} compact={compact} className={className} as={as}>
      {(missing || footnote) && (
        <p className="text-[13px] leading-snug text-ink-soft sm:text-sm">
          {missing && "Lending figures not yet added. "}
          {footnote}
        </p>
      )}
    </BlockCard>
  );
}
