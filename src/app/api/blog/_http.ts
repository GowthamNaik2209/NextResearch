import { NextResponse } from "next/server";

// Per user and changes on every tap: never cached anywhere.
export const NO_STORE = { "Cache-Control": "private, no-store" };

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });
export const signinRequired = () => json({ error: "signin_required" }, 401);
export const notFound = () => json({ error: "not_found" }, 404);

export const fail = (where: string, e: unknown) => {
  console.error(`blog ${where} failed`, e);
  return json({ error: "blog unavailable, try again" }, 500);
};
