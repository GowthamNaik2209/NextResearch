import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { getCurrentUser } from "@/lib/auth";
import { isOwner } from "@/lib/blog/access";
import { ownerQueue } from "@/lib/blog/store";
import { ModerationList } from "./ModerationList";

// Owner only, per request, never indexed. Anyone else (including signed out) gets the 404 page.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Comment moderation", robots: { index: false, follow: false } };

export default async function ModerationPage() {
  const user = await getCurrentUser();
  if (!isOwner(user?.email)) notFound();
  const { held, recent } = await ownerQueue();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col gap-8 px-5 pt-6 pb-14 sm:pt-10">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Comment moderation</h1>
        <ModerationList held={held} recent={recent} />
      </main>
      <SiteFooter />
    </>
  );
}
