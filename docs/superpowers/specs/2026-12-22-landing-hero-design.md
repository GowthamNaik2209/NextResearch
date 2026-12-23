# Landing hero: "Who gets paid when India builds?"

Approved by the owner on 22 Dec 2026 from a desktop and phone mockup, dark and light.

## Why

The old headline ("All your thematic research on India, in one place") says what the site holds, not
what a visitor gets. The new one asks the question the site answers, shows the product (a real 3D
map) beside it, and gives a first step to someone who has nothing to search for.

## What it shows

- Headline "Who gets paid when India builds?" and one line under it (a shorter one on phones).
- Tablet and desktop: "Explore an industry" (the featured map with its switcher open), "See how it
  works" (`#how`), "Free to explore, no sign-up needed."
- Search, then three example questions that link to pages which answer them. A new set each day
  (owner, 23 Dec 2026): one "who gets paid" industry, one what-if, one tool, each from its own list
  in `lib/landing/hero.ts`.
- "Jump to" links in place of the five quick buttons.
- On the right, still pictures of three live maps with tabs. Not on phones.
- One strip in place of the four big numbers: listed companies and themes (computed), and the 8 am
  weekday email as the reason to sign up. No line about price refreshes (owner).
- Phones: three steps, headline, one line, search, questions in a sideways row, one sign-up line.
- Sign-up lines are for signed-out visitors only.
- Below, on tablet and desktop: a featured thesis (owner, 23 Dec 2026), a different industry or
  policy each day until all have had a turn, on a soft lavender card (from the DII purple of the flows charts) (`.thesis-card`).
  The hero's buttons stay on the data center map.
- "Today" is the day in India. The page rebuilds when someone visits and the copy is over 15 minutes
  old, so the first visitor after midnight can still get yesterday's; the next one gets today's.
- The share card and link preview use the new headline. The search-engine title does not change.

## Approaches considered

- **Still pictures (chosen).** Fast, and one picture loads per visit. They need retaking when a map
  changes (`scripts/capture-hero-maps.mjs`).
- **The live 3D map in the hero.** Livelier, but every visitor would load three.js before anything else.
- **Keep the industry list.** Lightest, but it hides what makes the site different. Policies and IPOs
  lose their hero tabs; they stay in search and in the Analysis section.

## Next: the search box answers questions

Owner's request with the approval: once the Claude API is connected, the same box takes any question.
Names keep today's instant results; a question gets a written answer. That ships with the AI chat and
its own design note. Until then the box and its placeholder stay as they are, so it never invites a
question it can't answer. The three example questions then become the chat's starters.
