import { getPost } from "./posts";

const MAX_SLUGS = 50;

/** `?slugs=a,b` → unique slugs that exist in the registry, at most 50 (unknown ones are dropped). */
export function parseSlugs(q: string | null): string[] {
  if (!q) return [];
  const out: string[] = [];
  for (const raw of q.split(",")) {
    const s = raw.trim();
    if (s && !out.includes(s) && getPost(s)) out.push(s);
    if (out.length >= MAX_SLUGS) break;
  }
  return out;
}

/** Parse a JSON body defensively: anything that isn't a JSON object is null. */
export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  const body: unknown = await request.json().catch(() => null);
  return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
}
