// What to tell someone whose new basket wasn't made. (Every "start from" button now opens the
// unsaved draft on Create basket instead of saving a basket first, so only this message is left.)
export function basketCreateError(json: { error?: string; max?: number; have?: number; /** Sent to someone on Free: Pro's limit. */ proMax?: number } | null): string {
  if (json?.error !== "limit" || !json.max) return "Couldn\u2019t create it right now. Try again.";
  const { max, have = max, proMax } = json;
  // Over the limit (made with Pro, now on Free): every basket stays, so deleting one may not be enough.
  const room = have > max ? `Delete ${have - max + 1} to make another` : "Delete one to make another";
  return proMax ? `The Free plan has up to ${max} baskets and you have ${have}. ${room}, or get up to ${proMax} with Pro (see Pricing).` : `You have ${have} baskets, and the limit is ${max}. ${room}.`;
}
