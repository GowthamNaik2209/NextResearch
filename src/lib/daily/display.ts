// How the Daily's stored lines read on the page. An edition is stored once and never rewritten, so the
// wording is settled here, when a line is shown: NSE's filing categories become plain words, a move
// that rounds to 0.0% is "flat", ranges read "1 to 2%" and crore is "Cr". Pure (display.test.ts).

// What the company did, for each NSE filing category a story line can carry (filings/classify.ts). Each
// says no more than the category does; a category not listed here is shown as filed.
const FILED: Record<string, string> = {
  "Bagging/Receiving of orders/contracts": "wins an order",
  "Awarding of order(s)/contract(s)": "awards an order",
  Agreements: "signs an agreement",
  "Arrangements for strategic, technical, manufacturing, or marketing tie up": "enters a tie-up",
  "Capacity addition": "adds capacity",
  "Commencement of commercial production/operations": "starts commercial production",
  "Product launch": "launches a product",
  Acquisition: "reports an acquisition",
  "Sale or disposal": "reports a sale of a business or asset",
  "Amalgamation/Merger": "reports on a merger",
  Demerger: "reports on a demerger",
  "Scheme of Arrangement": "reports on a scheme of arrangement",
  "Other Restructuring": "reports on a restructuring",
  "Open Offer": "reports on an open offer",
  "Public Announcement-Open Offer": "reports on an open offer",
  "Disclosure under SEBI Takeover Regulations": "discloses a change in shareholding",
  "Issue of Securities": "reports on an issue of securities",
  "Preferential issue": "reports on a preferential issue of shares",
  "Rights Issue": "reports on a rights issue",
  Dividend: "announces a dividend",
  Buyback: "reports on a share buyback",
  "Public Announcement - Buyback of Shares": "announces a share buyback",
  "Post Buyback Public Announcement": "completes a share buyback",
  Bonus: "announces a bonus issue",
  "Stock split": "announces a stock split",
  "Credit Rating": "reports a credit rating",
  "Credit Rating- Revision": "reports a revised credit rating",
  "Credit Rating- New": "reports a new credit rating",
  "Credit Rating- Others": "reports a credit rating",
  "Change in Management": "reports a change in management",
  Appointment: "makes an appointment",
  "Resignation of Director/KMP/SMP": "reports a resignation of a director or senior manager",
  "Change in Director(s)": "reports a change of directors",
  "Change in Auditors": "reports a change of auditors",
  "Resignation of Statutory Auditor": "reports the resignation of its auditor",
  "Disclosure of material issue": "discloses a material issue",
  "Action(s) taken or orders passed": "reports an order passed by an authority",
  "Action(s) initiated or orders passed": "reports an action by an authority",
  "Pendency of Litigation(s)/dispute(s) or the outcome impacting the Company": "reports on a legal dispute",
  "Granting/withdrawal/surrender/cancellation/suspension of key licenses/ regulatory approvals": "reports on a licence or regulatory approval",
  "Disruption of Operations": "reports a disruption of operations",
  "Strikes/Lockouts/Disturbances": "reports a strike or lockout",
  "Fraud/Default/Arrest": "reports a fraud, default or arrest",
  "Monthly Business Updates": "gives its monthly business update",
  "quarterly results filed": "files its quarterly results",
};

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Longest first, so "Credit Rating- Revision" is read before "Credit Rating".
const SUBJECTS = Object.keys(FILED).sort((a, b) => b.length - a.length).map(escapeRe).join("|");
// "<Company>: <category>" or "<Company>, <category>", then the size in brackets when the line has one.
// The category must end the phrase (a bracket, a full stop, a separator or the line's end follows).
const FILING = new RegExp(`(?<=\\S)[:,] (${SUBJECTS})(?: \\(([^()]*)\\))?(?=$|[.;]| · )`, "g");
// A size that reads on as "worth ...": one share of revenue, profit or market value.
const WORTH = /^\d+(?:\.\d+)?% of (?:FY\d{2} (?:revenue|net profit)|market value)$/;

/** NSE's filing categories in a story line, in plain words: "Olectra Greentech wins an order worth 35% of FY26 revenue". */
export function plainFiling(text: string): string {
  return text.replace(FILING, (_, subject: string, size: string | undefined) => {
    const did = ` ${FILED[subject]}`;
    if (!size) return did;
    return subject === "Bagging/Receiving of orders/contracts" && WORTH.test(size) ? `${did} worth ${size}` : `${did} (${size})`;
  });
}

// "Autos drags the Nifty 0.0% to 25,660 as ...": an index that did not move was not lifted or dragged.
const FLAT_LEAD = /^.+? (?:lifts|drags) the Nifty 0\.0% to ([\d,]+)/;

/** A stored line as the page shows it. */
export function displayLine(text: string): string {
  return plainFiling(text)
    .replace(FLAT_LEAD, "The Nifty ends flat at $1")
    // "1–2%" reads "1 to 2%"; "₹42 cr" reads "₹42 Cr".
    .replace(/(\d)\s?[–—]\s?(?=\d)/g, "$1 to ")
    .replace(/(\d) ?cr\b/g, "$1 Cr");
}
