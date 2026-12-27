import Link from "next/link";
import type { FeaturedNote as Note } from "@/lib/landing/note";

/** The blog's newest post as one block: its label, headline and date, its opening lines and the way in (lib/landing/note.ts). */
export function FeaturedNote({ note }: { note: Note }) {
  // Phones show the marked sentence alone when the post has one; wider screens show every opening line.
  const hasMarked = note.lines.some((l) => l.marked);
  return (
    <section aria-labelledby="note-h" className="band">
      <div className="sr mx-auto grid max-w-page grid-cols-1 items-start gap-x-[4.5rem] gap-y-7 px-5 py-12 sm:py-[3.75rem] lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3.5">
          <p className="eyebrow text-[15px]">
            {note.label}
            {note.kicker ? `: ${note.kicker}` : ""}
          </p>
          <h2 id="note-h" className="font-display text-[2rem] leading-[1.06] font-semibold tracking-tight text-balance text-ink sm:text-[2.625rem]">
            {note.title}
          </h2>
          <p className="num text-sm text-ink-soft">{note.meta.join(" · ")}</p>
        </div>
        <div className="flex min-w-0 flex-col gap-[18px]">
          <p className="text-lg leading-[1.6] text-ink">
            {note.lines.map((l, i) => (
              <span key={i} className={!l.marked && hasMarked ? "max-md:hidden" : undefined}>
                {i > 0 && <span className={l.marked ? "max-md:hidden" : undefined}> </span>}
                {l.marked ? <span className="mk box-decoration-clone">{l.text}</span> : l.text}
              </span>
            ))}
          </p>
          <Link href={note.href} className="btn btn-solid btn-lg self-start px-5">
            Read the note
          </Link>
        </div>
      </div>
    </section>
  );
}
