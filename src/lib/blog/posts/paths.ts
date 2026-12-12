// Paths the browser pieces need, kept apart from the post registry so the reader pop-up does not ship
// every post's text to the browser.

/** The image of page `n` (1-based) of a post's PDF. */
export const pagePath = (slug: string, n: number) => `/blog/${slug}/p-${String(n).padStart(2, "0")}.webp`;
