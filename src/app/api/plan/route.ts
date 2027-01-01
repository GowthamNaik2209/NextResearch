import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { accessOf } from "@/lib/plan";

// GET: the reader's own plan, for the account menu and the Excel buttons (src/lib/plan-client.ts). Never cached.
export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json(await accessOf(user?.id ?? null), { headers: { "Cache-Control": "private, no-store" } });
}
