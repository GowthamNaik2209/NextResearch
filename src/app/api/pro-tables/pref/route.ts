import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureProfile } from "@/lib/profile";
import { getProPref, saveProPref } from "@/lib/protables/prefs";
import { readPrefBody } from "@/lib/protables/state";
import { READ_FAILED } from "@/lib/protables/pref-sync";

// Pro tables: the signed-in user's saved set (picked metrics and sort). Per user: never cached.
// GET answers 200 with signedIn false when signed out; a failed read answers pref null with error true
// (READ_FAILED: the page then keeps the browser's copy and saves nothing). PUT { pref } saves it.
const NO_STORE = { "Cache-Control": "private, no-store" };
const fail = (status: number, error: string) => NextResponse.json({ error }, { status, headers: NO_STORE });
const broke = (what: string, e: unknown) => {
  console.error(`pro-tables pref: ${what} failed`, e);
  return fail(500, "Saved sets are unavailable right now. Try again shortly.");
};

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ signedIn: false, pref: null }, { headers: NO_STORE });
  try {
    return NextResponse.json({ signedIn: true, pref: await getProPref(user.id) }, { headers: NO_STORE });
  } catch (e) {
    console.error("pro-tables pref: read failed", e);
    // Flagged, so the page can tell it from "nothing saved yet" and doesn't upload its browser set over the account's.
    return NextResponse.json(READ_FAILED, { headers: NO_STORE });
  }
}

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail(401, "Sign in to save your set");
  const pref = readPrefBody((await req.json().catch(() => null)) as unknown);
  if (!pref) return fail(400, "That set could not be read");
  try {
    if (user.email) await ensureProfile(user.id, user.email);
    await saveProPref(user.id, pref);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (e) {
    return broke("save", e);
  }
}
