// Telling a question from a name in the search box, and which page a question is asked on. Pure: runs in
// the browser as the reader types.
const STARTS =
  /^(?:who|whose|what|whats|what's|which|why|how|when|where|is|are|was|were|does|do|did|can|could|should|will|would|has|have|compare|show|list|rank|find|give|tell|explain|summari[sz]e|top|best|worst|highest|lowest|cheapest|biggest|largest|smallest|latest)\b/i;

/**
 * Whether typed text reads as a question. `best`: the closest name's score in the search box (0 = the
 * exact name, 1 = starts with the text), null for no match; `loaded`: names have been looked at. Until
 * then only a question mark makes a question, as "Best Agrolife Ltd" may turn out to be a name.
 */
export function looksLikeQuestion(text: string, names: { loaded: boolean; best: number | null }): boolean {
  const t = text.trim();
  if (t.length < 3) return false;
  const words = t.split(/\s+/).length;
  if (t.endsWith("?")) return words >= 2;
  if (!names.loaded) return false;
  // "Best Agrolife", "What a Bean": a name wins over a first word that could open a question.
  if (names.best != null && names.best <= 1) return false;
  if (words >= 3 && STARTS.test(t)) return true;
  // Several words that name nothing: "ai data centre companies with low debt".
  return names.best == null && words >= 3;
}

// The 3D explorer fills the screen with its own controls; the sign-in pages stay plain.
const NO_PANEL = [/^\/sector\/[^/]+\/explore/, /^\/(login|signup|auth)(\/|$)/];
/** Pages without the answer panel, where nothing offers to ask. */
export const noPanelOn = (pathname: string) => NO_PANEL.some((re) => re.test(pathname));

/** The page a reader is on, as the key the assistant's facts are filed under. The server checks it exists. */
export function pageKeyFor(pathname: string, params: { get(name: string): string | null }): string {
  const ipo = params.get("ipo");
  if (ipo) return `ipo:${ipo}`;
  const report = params.get("report");
  if (report) return `sector:${report}`;
  const [, first, second, third] = pathname.split("/");
  if (first === "sector" && second) return `sector:${second}`;
  if (first === "company" && second) return `company:${second}`;
  if (first === "docs" && second) return `sector:${second}`;
  if (first === "baskets" && second === "industry" && third) return `sector:${third}`;
  if (first === "ipos") return "ipos";
  const sector = params.get("sector");
  return sector ? `sector:${sector}` : "platform";
}
