"use client";

import { useSession, type SessionUser } from "@/lib/auth-session";
import { BasketDetail, type BasketDetailProps } from "./BasketDetail";

// BasketDetail on a cached public page (the industry baskets): whether the visitor is signed in
// (for "Copy to my baskets") is read in the browser, so the page itself never reads the request.
// Until it is known a copy goes through /login, which sends a signed-in visitor straight on.
export function PublicBasketDetail({ staging, ...props }: Omit<BasketDetailProps, "signedIn"> & { staging: SessionUser | null }) {
  const s = useSession(staging);
  return <BasketDetail {...props} signedIn={s.status === "in"} />;
}
