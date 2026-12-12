/** Sign-in link that lands back on the post (or re-triggers its PDF download). */
export function loginHref(slug: string, opts?: { download?: boolean }): string {
  return `/login?next=${encodeURIComponent(`/blog/${slug}${opts?.download ? "?download=1" : ""}`)}`;
}
