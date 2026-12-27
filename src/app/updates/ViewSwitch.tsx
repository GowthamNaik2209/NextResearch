import Link from "next/link";
import type { Period } from "@/lib/flows/periods";
import { updatesHref, type UpdatesView } from "./controls";

const VIEWS: { view: UpdatesView; label: string }[] = [
  { view: "news", label: "News" },
  { view: "filings", label: "Filings" },
  { view: "flows", label: "FII / DII" },
];

// Headlines, corporate filings or the FII / DII view, for the industry picked above. Links, so each view has its own
// address and the browser's back button returns to the other.
export function ViewSwitch({ view, sector, period }: { view: UpdatesView; sector?: string; period?: Period }) {
  return (
    <nav aria-label="Updates views" className="flex gap-x-7 border-b border-line">
      {VIEWS.map((v) => (
        <Link key={v.view} href={updatesHref({ sector, view: v.view, period })} scroll={false} aria-current={v.view === view ? "page" : undefined} className="tab -mb-px min-h-11">
          {v.label}
        </Link>
      ))}
    </nav>
  );
}
