# Ask NextResearch: design

Approved by the owner on 22 Dec 2026 from the mockup in chat.

## Intent
A reader types any question into the search box and gets an answer from NextResearch's own data, with
the figures shown and links to the pages used. It has to be right more than it has to be clever.

**Not in scope:** buy/sell advice, price targets, answers from the open web, saved chat history.

## What the reader sees
- **Search box** (landing hero and header search): a name works as before. A question puts "Ask
  NextResearch" first and Enter asks it; a name keeps the Ask row last.
- **Panel:** a side panel on md and up, also opened by a small button on every page except the 3D
  explorer and the sign-in pages (opens on hover, as decided in Oct). Below md there is no button (the tab bar has the
  bottom): it opens full screen from the header search.
- **Follow-ups:** the conversation is kept while the page is open, in the browser only.
- **Signed out:** ready-made questions, answered by our own code, work for everyone. A typed question
  needs a free account; it is kept in the browser and asked once they are signed in.
- **Always shown:** "Beta Stage, written from NextResearch Data, not investment advice." (owner, 23 Dec 2026). That questions go to Anthropic is said only by Intel itself when asked where its data comes from; no page shows it.
- **Tone (owner, 23 Dec 2026):** answers open on the answer, never on what NextResearch lacks. General public knowledge may be used, in words only; every figure is still a lookup's. Off-area questions get a friendly line on what Intel is for.

## How it answers
1. Claude gets the question, the last few turns, the page the reader is on, and a set of lookups.
2. It calls lookups, our code runs them, and it writes a short answer plus which table to show.
3. Our code draws the table from the lookup's rows; the model never types a table.
4. Every number in the text must be in a lookup result (or the reader's own question), with the same kind of
   unit, and on a line about a company that sentence names. One retry, then links to the pages instead.

Lookups: open a page (industry, company, IPO, help topic), rank or filter companies on any Pro table metric,
compare named companies, industry returns, news and filings, FII/DII flows.

## Limits, cost, privacy
- 20 typed questions a reader a day (`AskUsage`: user, day, count; no question text), 1,000 across the site. One that reached the model counts even if its answer fails the checks. Needs a migration: owner's OK first.
- API error, no credits, limit unreadable: page links, never a blank. Search and ready-made questions keep working.
- Model: Haiku 5.5, Sonnet 5.6 and Opus 5.6 on the same 40 questions; the cheapest that gets them right. Owner, 22 Dec 2026: start with the cheapest, Haiku 5.5, and move up only if its answers fall short.

## Approaches considered
- **Lookups (picked):** handles rankings, comparisons and follow-ups; two or three model calls a question.
- **Guess the pages, send their facts (Oct version):** one call, but could only answer about pages it guessed.
- **Send everything every time:** simple, but slow, dear, and weaker on exact rankings.

## Changed from October
Claude instead of Groq; lookups; follow-ups; a daily cap; no floating button on phones.
