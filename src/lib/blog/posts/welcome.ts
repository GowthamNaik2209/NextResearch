import type { BlogPost } from "../types";

// Placeholder until the Atlas posts replace it.
export const welcome: BlogPost = {
  slug: "welcome",
  title: "Welcome to the NextResearch blog",
  date: "2026-12-12",
  tags: ["Updates"],
  summary: "Notes on the industries behind the covered companies.",
  cover: { src: "/blog/welcome/cover.png", alt: "NextResearch blog" },
  sections: [{ heading: "Coming soon", paragraphs: ["The first posts land here shortly."] }],
};
