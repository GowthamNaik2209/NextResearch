// Reading a price band string, shared by the deck join (index.ts) and the live block (live.ts).

/** "₹143 - 151" -> 151; "₹1,700 - 1,785 (priced at ₹1,785)" -> 1785: the band's highest figure. */
export function priceBandTop(band: string | null | undefined): number | null {
  const nums = (band ?? "").match(/\d[\d,]*(?:\.\d+)?/g)?.map((x) => parseFloat(x.replace(/,/g, ""))) ?? [];
  const top = Math.max(...nums.filter((n) => Number.isFinite(n) && n > 0));
  return Number.isFinite(top) ? top : null;
}
