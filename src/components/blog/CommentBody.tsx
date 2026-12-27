// A comment's text, exactly as typed: React escapes it (never dangerouslySetInnerHTML), line breaks
// stay (pre-wrap), and a pasted URL stays plain text, not a link.
export function CommentBody({ body }: { body: string }) {
  return <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink [overflow-wrap:anywhere]">{body}</p>;
}
